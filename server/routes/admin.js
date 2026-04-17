const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const { authMiddleware, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: '아이디와 비밀번호를 입력해주세요'
      });
    }

    const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: '잘못된 자격 증명입니다'
      });
    }

    const isValid = bcrypt.compareSync(password, user.password);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: '잘못된 자격 증명입니다'
      });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      data: {
        token,
        username: user.username,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Site user login (for site code users)
router.post('/site-login', (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: '아이디와 비밀번호를 입력해주세요'
      });
    }

    const siteCode = db.prepare('SELECT * FROM site_codes WHERE username = ?').get(username);

    if (!siteCode) {
      return res.status(401).json({
        success: false,
        message: '잘못된 자격 증명입니다'
      });
    }

    const isValid = bcrypt.compareSync(password, siteCode.password);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: '잘못된 자격 증명입니다'
      });
    }

    const token = jwt.sign(
      { id: siteCode.id, username: siteCode.username, role: 'site', siteCode: siteCode.code },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      data: {
        token,
        username: siteCode.username,
        role: 'site',
        siteCode: siteCode.code,
        siteName: siteCode.name
      }
    });

  } catch (error) {
    console.error('Site login error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

router.post('/site-codes', authMiddleware, (req, res) => {
  try {
    const { code, name, username, password, subdomain: customSubdomain, walletAddress, evmWalletAddress } = req.body;

    if (!code || !name || !username || !password) {
      return res.status(400).json({
        success: false,
        message: '코드, 이름, 아이디, 비밀번호를 입력해주세요'
      });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    // Use provided subdomain or auto-generate from code (lowercase)
    const subdomain = customSubdomain ? customSubdomain.toLowerCase() : code.toLowerCase();

    const stmt = db.prepare('INSERT INTO site_codes (code, name, username, password, subdomain, wallet_address, evm_wallet_address) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const result = stmt.run(code, name, username, hashedPassword, subdomain, walletAddress || null, evmWalletAddress || null);

    res.json({
      success: true,
      data: {
        id: result.lastInsertRowid,
        code,
        name,
        username,
        subdomain,
        walletAddress: walletAddress || null,
        evmWalletAddress: evmWalletAddress || null,
        status: 'active'
      }
    });

  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({
        success: false,
        message: '이미 존재하는 사이트 코드입니다'
      });
    }

    console.error('Create site code error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Site user specific sessions (only their own site code)
router.get('/site/sessions', authMiddleware, (req, res) => {
  try {
    if (req.user.role !== 'site') {
      return res.status(403).json({
        success: false,
        message: '접근 거부되었습니다'
      });
    }

    const siteCode = req.user.siteCode;
    const { status } = req.query;

    let query = 'SELECT * FROM payment_sessions WHERE site_code = ?';
    const params = [siteCode];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    const sessions = db.prepare(query).all(...params);

    res.json({
      success: true,
      data: sessions
    });

  } catch (error) {
    console.error('Get site sessions error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Get site admin's own profile (id, wallet_address, etc.)
router.get('/site/profile', authMiddleware, (req, res) => {
  try {
    if (req.user.role !== 'site') {
      return res.status(403).json({ success: false, message: '접근 거부되었습니다' });
    }
    const site = db.prepare(
      'SELECT id, code, name, username, wallet_address, evm_wallet_address, status FROM site_codes WHERE code = ?'
    ).get(req.user.siteCode);
    if (!site) {
      return res.status(404).json({ success: false, message: '사이트를 찾을 수 없습니다' });
    }
    res.json({ success: true, data: site });
  } catch (error) {
    console.error('Site profile error:', error);
    res.status(500).json({ success: false, message: '서버 내부 오류' });
  }
});

router.get('/site-codes', authMiddleware, (req, res) => {
  try {
    const siteCodes = db.prepare('SELECT * FROM site_codes ORDER BY created_at DESC').all();

    res.json({
      success: true,
      data: siteCodes
    });

  } catch (error) {
    console.error('Get site codes error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

router.delete('/site-codes/:id', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;

    const stmt = db.prepare('DELETE FROM site_codes WHERE id = ?');
    const result = stmt.run(id);

    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: '사이트 코드를 찾을 수 없습니다'
      });
    }

    res.json({
      success: true,
      message: '사이트 코드가 성공적으로 삭제되었습니다'
    });

  } catch (error) {
    console.error('Delete site code error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

router.put('/site-codes/:id', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;
    const { name, username, password, status, walletAddress, evmWalletAddress } = req.body;

    const siteCode = db.prepare('SELECT * FROM site_codes WHERE id = ?').get(id);

    if (!siteCode) {
      return res.status(404).json({
        success: false,
        message: '사이트 코드를 찾을 수 없습니다'
      });
    }

    // Role-based access check
    if (req.user.role === 'site' && req.user.siteCode !== siteCode.code) {
      return res.status(403).json({
        success: false,
        message: '본인 사이트만 수정할 수 있습니다'
      });
    }

    // Site admins can only update wallet addresses
    if (req.user.role === 'site' && (name || username || password || status)) {
      return res.status(403).json({
        success: false,
        message: '지갑 주소만 수정할 수 있습니다'
      });
    }

    let updates = [];
    let values = [];

    if (name) {
      updates.push('name = ?');
      values.push(name);
    }

    if (username && username !== siteCode.username) {
      // Check if username already exists
      const existing = db.prepare('SELECT * FROM site_codes WHERE username = ? AND id != ?').get(username, id);
      if (existing) {
        return res.status(400).json({
          success: false,
          message: '이미 존재하는 아이디입니다'
        });
      }
      updates.push('username = ?');
      values.push(username);
    }

    if (password) {
      const hashedPassword = bcrypt.hashSync(password, 10);
      updates.push('password = ?');
      values.push(hashedPassword);
    }

    if (status && ['active', 'inactive'].includes(status)) {
      updates.push('status = ?');
      values.push(status);
    }

    if (walletAddress !== undefined) {
      updates.push('wallet_address = ?');
      values.push(walletAddress);
    }

    if (evmWalletAddress !== undefined) {
      updates.push('evm_wallet_address = ?');
      values.push(evmWalletAddress);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: '업데이트할 필드가 없습니다'
      });
    }

    values.push(id);
    const query = `UPDATE site_codes SET ${updates.join(', ')} WHERE id = ?`;
    const stmt = db.prepare(query);
    const result = stmt.run(...values);

    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: '사이트 코드를 찾을 수 없습니다'
      });
    }

    res.json({
      success: true,
      message: '사이트 코드가 업데이트되었습니다'
    });

  } catch (error) {
    console.error('Update site code error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

router.get('/sessions', authMiddleware, (req, res) => {
  try {
    const { site_code, status } = req.query;

    let query = 'SELECT * FROM payment_sessions WHERE status != \'completed\' AND (expires_at IS NULL OR expires_at > ?)';
    const params = [new Date().toISOString()];

    if (site_code || status) {
      query += ' AND';
      const conditions = [];

      if (site_code) {
        conditions.push(' site_code = ?');
        params.push(site_code);
      }

      if (status) {
        conditions.push(' status = ?');
        params.push(status);
      }

      query += conditions.join(' AND');
    }

    query += ' ORDER BY created_at DESC';

    const sessions = db.prepare(query).all(...params);

    res.json({
      success: true,
      data: sessions
    });

  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Get completed sessions for settlements (never expires)
router.get('/sessions/completed', authMiddleware, (req, res) => {
  try {
    const { site_code } = req.query;

    let query = 'SELECT * FROM payment_sessions WHERE status = \'completed\'';
    const params = [];

    if (site_code) {
      query += ' AND site_code = ?';
      params.push(site_code);
    }

    query += ' ORDER BY completed_at DESC';

    const sessions = db.prepare(query).all(...params);

    res.json({
      success: true,
      data: sessions
    });

  } catch (error) {
    console.error('Get completed sessions error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Site user specific settlements (only their own site code)
router.get('/site/settlements', authMiddleware, (req, res) => {
  try {
    if (req.user.role !== 'site') {
      return res.status(403).json({
        success: false,
        message: '접근 거부되었습니다'
      });
    }

    const siteCode = req.user.siteCode;

    const settlements = db.prepare(
      'SELECT * FROM settlements WHERE site_code = ? ORDER BY created_at DESC'
    ).all(siteCode);

    res.json({
      success: true,
      data: settlements
    });

  } catch (error) {
    console.error('Get site settlements error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Site user specific manual settlement
router.post('/site/settlements/manual', authMiddleware, (req, res) => {
  try {
    if (req.user.role !== 'site') {
      return res.status(403).json({
        success: false,
        message: '접근 거부되었습니다'
      });
    }

    const { session_ids } = req.body;
    const siteCode = req.user.siteCode;

    if (!session_ids || session_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '세션 ID를 입력해주세요'
      });
    }

    const placeholders = session_ids.map(() => '?').join(',');
    const sessions = db.prepare(
      `SELECT * FROM payment_sessions WHERE session_id IN (${placeholders}) AND site_code = ? AND status = 'completed'`
    ).all(...session_ids, siteCode);

    if (!sessions || sessions.length === 0) {
      return res.status(404).json({
        success: false,
        message: '완료된 세션을 찾을 수 없습니다'
      });
    }

    const insertStmt = db.prepare(
      'INSERT INTO settlements (site_code, session_id, amount, type, status) VALUES (?, ?, ?, ?, ?)'
    );

    const settlements = [];

    for (const session of sessions) {
      const result = insertStmt.run(
        session.site_code,
        session.session_id,
        session.amount,
        'manual',
        'completed'
      );

      settlements.push({
        id: result.lastInsertRowid,
        site_code: session.site_code,
        session_id: session.session_id,
        amount: session.amount
      });
    }

    res.json({
      success: true,
      data: settlements
    });

  } catch (error) {
    console.error('Site manual settlement error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

router.post('/settlements/manual', authMiddleware, (req, res) => {
  try {
    const { site_code, session_ids } = req.body;

    if (!site_code && !session_ids) {
      return res.status(400).json({
        success: false,
        message: '사이트 코드 또는 세션 ID를 입력해주세요'
      });
    }

    let sessions;

    if (session_ids && session_ids.length > 0) {
      const placeholders = session_ids.map(() => '?').join(',');
      sessions = db.prepare(
        `SELECT * FROM payment_sessions WHERE session_id IN (${placeholders}) AND status = 'completed'`
      ).all(...session_ids);
    } else if (site_code) {
      sessions = db.prepare(
        'SELECT * FROM payment_sessions WHERE site_code = ? AND status = \'completed\''
      ).all(site_code);
    }

    if (!sessions || sessions.length === 0) {
      return res.status(404).json({
        success: false,
        message: '완료된 세션을 찾을 수 없습니다'
      });
    }

    const insertStmt = db.prepare(
      'INSERT INTO settlements (site_code, session_id, amount, type, status) VALUES (?, ?, ?, ?, ?)'
    );

    const settlements = [];

    for (const session of sessions) {
      const result = insertStmt.run(
        session.site_code,
        session.session_id,
        session.amount,
        'manual',
        'completed'
      );

      settlements.push({
        id: result.lastInsertRowid,
        site_code: session.site_code,
        session_id: session.session_id,
        amount: session.amount
      });
    }

    res.json({
      success: true,
      data: settlements
    });

  } catch (error) {
    console.error('Manual settlement error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

router.post('/settlements/auto', authMiddleware, (req, res) => {
  try {
    const sessions = db.prepare(
      'SELECT * FROM payment_sessions WHERE status = \'completed\' AND session_id NOT IN (SELECT session_id FROM settlements WHERE session_id IS NOT NULL)'
    ).all();

    if (sessions.length === 0) {
      return res.json({
        success: true,
        data: [],
        message: '정산할 세션이 없습니다'
      });
    }

    const insertStmt = db.prepare(
      'INSERT INTO settlements (site_code, session_id, amount, type, status) VALUES (?, ?, ?, ?, ?)'
    );

    const settlements = [];

    for (const session of sessions) {
      const result = insertStmt.run(
        session.site_code,
        session.session_id,
        session.amount,
        'auto',
        'completed'
      );

      settlements.push({
        id: result.lastInsertRowid,
        site_code: session.site_code,
        session_id: session.session_id,
        amount: session.amount
      });
    }

    res.json({
      success: true,
      data: settlements
    });

  } catch (error) {
    console.error('Auto settlement error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

router.get('/settlements', authMiddleware, (req, res) => {
  try {
    const { site_code } = req.query;

    let query = 'SELECT * FROM settlements';
    const params = [];

    if (site_code) {
      query += ' WHERE site_code = ?';
      params.push(site_code);
    }

    query += ' ORDER BY created_at DESC';

    const settlements = db.prepare(query).all(...params);

    res.json({
      success: true,
      data: settlements
    });

  } catch (error) {
    console.error('Get settlements error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

router.get('/stats', authMiddleware, (req, res) => {
  try {
    const totalSessions = db.prepare('SELECT COUNT(*) as count FROM payment_sessions').get();
    const pendingSessions = db.prepare('SELECT COUNT(*) as count FROM payment_sessions WHERE status IN (\'pending\', \'in_progress\')').get();
    const completedSessions = db.prepare('SELECT COUNT(*) as count FROM payment_sessions WHERE status = \'completed\'').get();
    const totalAmount = db.prepare('SELECT SUM(amount) as total FROM payment_sessions WHERE status = \'completed\'').get();
    const totalFiatAmount = db.prepare('SELECT SUM(fiat_amount) as total FROM payment_sessions WHERE status = \'completed\' AND fiat_amount IS NOT NULL').get();
    const settledAmount = db.prepare('SELECT SUM(amount) as total FROM settlements WHERE status = \'completed\'').get();

    res.json({
      success: true,
      data: {
        totalSessions: totalSessions.count,
        pendingSessions: pendingSessions.count,
        completedSessions: completedSessions.count,
        totalAmount: totalAmount.total || 0,
        totalFiatAmount: totalFiatAmount.total || 0,
        settledAmount: settledAmount.total || 0
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Get site-wise stats with daily and monthly totals
router.get('/stats/site-wise', authMiddleware, (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;
    const monthStart = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;
    const monthEnd = currentMonth === 12 
      ? `${currentYear + 1}-01-01` 
      : `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`;

    // Site-wise totals
    const siteStats = db.prepare(`
      SELECT 
        site_code,
        SUM(fiat_amount) as total_krw,
        SUM(amount) as total_usdt,
        COUNT(*) as completed_count
      FROM payment_sessions 
      WHERE status = 'completed' 
      GROUP BY site_code
      ORDER BY total_krw DESC
    `).all();

    // Daily totals
    const dailyStats = db.prepare(`
      SELECT 
        SUM(fiat_amount) as total_krw,
        SUM(amount) as total_usdt
      FROM payment_sessions 
      WHERE status = 'completed' 
        AND date(completed_at) = date('now')
    `).get();

    // Monthly totals
    const monthlyStats = db.prepare(`
      SELECT 
        SUM(fiat_amount) as total_krw,
        SUM(amount) as total_usdt
      FROM payment_sessions 
      WHERE status = 'completed' 
        AND completed_at >= ? 
        AND completed_at < ?
    `).get(monthStart, monthEnd);

    // Total all-time
    const totalStats = db.prepare(`
      SELECT 
        SUM(fiat_amount) as total_krw,
        SUM(amount) as total_usdt
      FROM payment_sessions 
      WHERE status = 'completed'
    `).get();

    res.json({
      success: true,
      data: {
        sites: siteStats || [],
        daily: {
          krw: dailyStats?.total_krw || 0,
          usdt: dailyStats?.total_usdt || 0
        },
        monthly: {
          krw: monthlyStats?.total_krw || 0,
          usdt: monthlyStats?.total_usdt || 0
        },
        total: {
          krw: totalStats?.total_krw || 0,
          usdt: totalStats?.total_usdt || 0
        }
      }
    });

  } catch (error) {
    console.error('Get site-wise stats error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Get monthly settlement stats by site code
router.get('/stats/monthly-settlements', authMiddleware, (req, res) => {
  try {
    const { year = new Date().getFullYear(), month = new Date().getMonth() + 1 } = req.query;
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`;

    const monthlyData = db.prepare(`
      SELECT 
        site_code,
        SUM(amount) as total_amount,
        COUNT(*) as settlement_count
      FROM payment_sessions 
      WHERE status = 'completed' 
        AND created_at >= ? 
        AND created_at < ?
      GROUP BY site_code
      ORDER BY total_amount DESC
    `).all(startDate, endDate);

    const last6Months = db.prepare(`
      SELECT 
        strftime('%Y-%m', created_at) as month,
        site_code,
        SUM(amount) as total_amount
      FROM payment_sessions 
      WHERE status = 'completed' 
        AND created_at >= date('now', '-6 months')
      GROUP BY strftime('%Y-%m', created_at), site_code
      ORDER BY month DESC, total_amount DESC
    `).all();

    res.json({
      success: true,
      data: {
        currentMonth: monthlyData,
        last6Months: last6Months
      }
    });

  } catch (error) {
    console.error('Get monthly settlements error:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Get global settings
router.get('/settings', authMiddleware, (req, res) => {
  try {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    const data = {};
    rows.forEach(r => { data[r.key] = r.value; });
    res.json({ success: true, data });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ success: false, message: '서버 내부 오류' });
  }
});

// Update global settings (super admin only)
router.put('/settings', authMiddleware, (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: '접근 거부되었습니다' });
    }
    const { preferred_network } = req.body;
    const allowed = ['TRON', 'BSC'];
    if (preferred_network && !allowed.includes(preferred_network)) {
      return res.status(400).json({ success: false, message: '유효하지 않은 네트워크입니다' });
    }
    if (preferred_network) {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('preferred_network', preferred_network);
    }
    res.json({ success: true, message: '설정이 저장되었습니다' });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ success: false, message: '서버 내부 오류' });
  }
});

module.exports = router;
