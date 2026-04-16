const bcrypt = require('bcryptjs');
const db = require('./database');

const username = 'admin';
const password = '1234';
const role = 'admin';

const hashedPassword = bcrypt.hashSync(password, 10);

const stmt = db.prepare('INSERT OR REPLACE INTO admin_users (username, password, role) VALUES (?, ?, ?)');
stmt.run(username, hashedPassword, role);

console.log('Admin user created: admin/1234 (role: admin)');
