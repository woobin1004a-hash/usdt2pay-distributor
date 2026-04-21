const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.NODE_ENV === 'test'
  ? path.join(__dirname, 'payment_test.db')
  : path.join(__dirname, 'payment_new.db');
const db = new Database(dbPath);

// Delete log file
const deleteLogFile = path.join(__dirname, 'delete_log.json');

// Store original prepare method
const originalPrepare = db.prepare.bind(db);

// Safe database wrapper to prevent accidental deletion
const safePrepare = (sql) => {
  const stmt = originalPrepare(sql);
  
  // Check if it's a DELETE query
  if (sql.trim().toUpperCase().startsWith('DELETE FROM')) {
    // Check if WHERE clause exists
    if (!sql.toUpperCase().includes('WHERE')) {
      throw new Error('DELETE query without WHERE clause is not allowed');
    }
    
    // Log delete operation
    const originalRun = stmt.run.bind(stmt);
    stmt.run = function(...args) {
      const logEntry = {
        timestamp: new Date().toISOString(),
        sql: sql,
        args: args,
        table: sql.match(/DELETE FROM (\w+)/)?.[1] || 'unknown'
      };
      
      // Append to delete log
      const logs = fs.existsSync(deleteLogFile) 
        ? JSON.parse(fs.readFileSync(deleteLogFile, 'utf8'))
        : [];
      logs.push(logEntry);
      fs.writeFileSync(deleteLogFile, JSON.stringify(logs, null, 2));
      
      console.log(`[DELETE LOG] ${logEntry.timestamp} - Table: ${logEntry.table}, SQL: ${sql}`);
      
      return originalRun(...args);
    };
  }
  
  return stmt;
};

// Override prepare method
db.prepare = safePrepare;

db.exec(`
  CREATE TABLE IF NOT EXISTS site_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    status TEXT DEFAULT 'active',
    subdomain TEXT,
    wallet_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS payment_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT UNIQUE NOT NULL,
    site_code TEXT NOT NULL,
    order_ref TEXT NOT NULL,
    amount REAL NOT NULL,
    fiat_amount REAL,
    status TEXT DEFAULT 'pending',
    payment_url TEXT,
    expires_at DATETIME,
    completed_at DATETIME,
    transaction_hash TEXT,
    buyer_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settlements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_code TEXT,
    session_id TEXT,
    amount REAL NOT NULL,
    settlement_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    type TEXT DEFAULT 'manual',
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS wallet_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_code TEXT NOT NULL,
    buyer_name TEXT NOT NULL,
    wallet_index INTEGER NOT NULL,
    wallet_address TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(site_code, buyer_name)
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_site_code ON payment_sessions(site_code);
  CREATE INDEX IF NOT EXISTS idx_sessions_status ON payment_sessions(status);
  CREATE INDEX IF NOT EXISTS idx_settlements_site_code ON settlements(site_code);
  CREATE INDEX IF NOT EXISTS idx_wallet_assignments ON wallet_assignments(site_code, buyer_name);
`);

db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('preferred_network', 'TRON')").run();

// Add buyer_id column if not exists
try {
  db.exec('ALTER TABLE payment_sessions ADD COLUMN buyer_id TEXT');
  console.log('Added buyer_id column to payment_sessions table');
} catch (error) {
  // Column might already exist, ignore error
  if (!error.message.includes('duplicate column name')) {
    console.log('buyer_id column already exists or error:', error.message);
  }
}

// Add wallet_address column to site_codes if not exists
try {
  db.exec('ALTER TABLE site_codes ADD COLUMN wallet_address TEXT');
  console.log('Added wallet_address column to site_codes table');
} catch (error) {
  if (!error.message.includes('duplicate column name')) {
    console.log('wallet_address column already exists or error:', error.message);
  }
}

// Add evm_wallet_address column to site_codes if not exists
try {
  db.exec('ALTER TABLE site_codes ADD COLUMN evm_wallet_address TEXT');
  console.log('Added evm_wallet_address column to site_codes table');
} catch (error) {
  if (!error.message.includes('duplicate column name')) {
    console.log('evm_wallet_address column already exists or error:', error.message);
  }
}

console.log('Database initialized successfully');
console.log('DELETE query protection enabled - all delete operations will be logged');

module.exports = db;
