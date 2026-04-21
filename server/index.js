const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fetch = require('node-fetch');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
require('dotenv').config();

const db = require('./database');
const adminRouter = require('./routes/admin');
const walletRouter = require('./routes/wallet');
const walletService = require('./services/walletService');
const { extractSubdomain } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: '*',
  credentials: true
}));

app.use(express.json());

// Serve static files from client/dist
app.use(express.static(path.join(__dirname, '../client/dist')));

app.use('/api/admin', adminRouter);
app.use('/api/wallet', walletRouter);

// Get site info by subdomain (public endpoint)
app.get('/api/site-info', (req, res) => {
  try {
    const subdomain = extractSubdomain(req);

    if (!subdomain) {
      return res.status(400).json({
        success: false,
        message: '서브도메인을 찾을 수 없습니다'
      });
    }

    const siteCode = db.prepare('SELECT code, name, subdomain FROM site_codes WHERE subdomain = ? AND status = \'active\'').get(subdomain);

    if (!siteCode) {
      return res.status(404).json({
        success: false,
        message: '사이트를 찾을 수 없습니다'
      });
    }

    res.json({
      success: true,
      data: {
        code: siteCode.code,
        name: siteCode.name,
        subdomain: siteCode.subdomain
      }
    });
  } catch (error) {
    console.error('Error fetching site info:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류'
    });
  }
});

// Get USDT/KRW exchange rate from Upbit (proxy endpoint to avoid CORS)
app.get('/api/exchange-rate', async (req, res) => {
  try {
    const response = await fetch('https://api.upbit.com/v1/ticker?markets=KRW-USDT');
    const data = await response.json();

    if (data && data.length > 0) {
      res.json({
        success: true,
        rate: parseFloat(data[0].trade_price)
      });
    } else {
      res.status(500).json({
        success: false,
        message: '시세 조회 실패'
      });
    }
  } catch (error) {
    console.error('Error fetching exchange rate:', error);
    res.status(500).json({
      success: false,
      message: '시세 조회 실패'
    });
  }
});

const XTRADERS_API_KEY = process.env.XTRADERS_API_KEY;
const XTRADERS_API_URL = (process.env.XTRADERS_API_URL || 'https://api.xtraders.io').replace(/\/$/, '');
const DESTINATION_WALLET = process.env.DESTINATION_WALLET_ADDRESS;

const sessions = new Map();

app.post('/api/external-payment/sessions', async (req, res) => {
  try {
    const {
      orderRef,
      amount,
      fiatAmount,
      destinationWalletAddress,
      shopperIdentifier,
      preferredNetwork,
      redirectUrl,
      siteCode
    } = req.body;

    // Auto-generate orderRef if not provided (YYMMDD-HHMMSS format)
    let generatedOrderRef = orderRef;
    if (!orderRef) {
      const now = new Date();
      const dateStr = now.toISOString().slice(2, 10).replace(/-/g, ''); // YYMMDD
      const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, ''); // HHMMSS
      generatedOrderRef = `${dateStr}-${timeStr}`;
    }

    // Extract subdomain from request host for automatic site code lookup
    const subdomain = extractSubdomain(req);
    console.log('Host header:', req.headers.host);
    console.log('Extracted subdomain:', subdomain);
    let actualSiteCode = siteCode;

    // If siteCode is not provided, try to get it from subdomain
    if (!siteCode && subdomain) {
      const siteCodeData = db.prepare('SELECT * FROM site_codes WHERE subdomain = ? AND status = \'active\'').get(subdomain);
      console.log('Site code lookup result:', siteCodeData);
      if (siteCodeData) {
        actualSiteCode = siteCodeData.code;
        console.log('Auto-detected site code:', actualSiteCode);
      }
    }

    if (!amount || !actualSiteCode) {
      return res.status(400).json({
        success: false,
        message: '금액과 사이트 코드를 입력해주세요'
      });
    }

    const siteCodeData = db.prepare('SELECT * FROM site_codes WHERE code = ? AND status = \'active\'').get(actualSiteCode);

    if (!siteCodeData) {
      return res.status(400).json({
        success: false,
        message: '유효하지 않거나 비활성화된 사이트 코드입니다'
      });
    }

    const networkSetting = db.prepare("SELECT value FROM settings WHERE key = 'preferred_network'").get();
    const resolvedNetwork = networkSetting?.value || 'TRON';
    let resolvedWallet;
    if (resolvedNetwork === 'BSC') {
      const shopperName = shopperIdentifier || req.body.shopperIdentifier;
      const assigned = process.env.WALLET_MNEMONIC && shopperName
        ? walletService.assignWallet(actualSiteCode, shopperName)
        : null;
      resolvedWallet = assigned?.address || destinationWalletAddress || siteCodeData.evm_wallet_address || DESTINATION_WALLET;
    } else {
      resolvedWallet = destinationWalletAddress || siteCodeData.wallet_address || DESTINATION_WALLET;
    }
    console.log('[SESSION] networkSetting:', networkSetting);
    console.log('[SESSION] resolvedNetwork:', resolvedNetwork);
    console.log('[SESSION] resolvedWallet:', resolvedWallet);
    const sessionData = {
      orderRef: generatedOrderRef,
      amount: parseFloat(amount),
      fiatAmount: fiatAmount ? parseFloat(fiatAmount) : undefined,
      destinationWalletAddress: resolvedWallet,
      shopperIdentifier: uuidv4(), // Always use UUID for XTraders API
      preferredNetwork: resolvedNetwork
    };

    const apiUrl = `${XTRADERS_API_URL}/api/external-payment/sessions`;
    console.log('XTraders API URL:', apiUrl);
    console.log('XTRADERS_API_URL:', XTRADERS_API_URL);

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': XTRADERS_API_KEY
      },
      body: JSON.stringify(sessionData)
    });

    const rawText = await response.text();
    console.log('[XTraders] Response status:', response.status);
    console.log('[XTraders] Response body (first 300):', rawText.substring(0, 300));
    let data;
    try { data = JSON.parse(rawText); } catch(e) {
      return res.status(500).json({ success: false, message: `XTraders API 응답 오류 (${response.status}): ${rawText.substring(0, 200)}` });
    }

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: data.message || '결제 세션 생성 실패'
      });
    }

    sessions.set(data.sessionId, {
      ...sessionData,
      sessionId: data.sessionId,
      status: 'pending',
      createdAt: new Date().toISOString()
    });

    // Store in database
    const insertStmt = db.prepare(`
      INSERT INTO payment_sessions (
        session_id, site_code, order_ref, amount, fiat_amount, 
        status, payment_url, expires_at, completed_at, transaction_hash, buyer_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertStmt.run(
      data.sessionId,
      actualSiteCode,
      generatedOrderRef,
      sessionData.amount,
      sessionData.fiatAmount,
      'pending',
      data.paymentUrl,
      data.expiresAt,
      data.completedAt,
      data.transactionHash,
      shopperIdentifier // Store actual buyer ID
    );

    res.json({
      success: true,
      data: {
        sessionId: data.sessionId,
        paymentUrl: data.paymentUrl,
        expiresAt: data.expiresAt,
        status: data.status,
        orderRef: sessionData.orderRef,
        amount: sessionData.amount,
        fiatAmount: sessionData.fiatAmount,
        buyerId: shopperIdentifier, // Send actual buyer ID
        shopperIdentifier: sessionData.shopperIdentifier, // Keep for compatibility
        completedAt: null
      }
    });

  } catch (error) {
    console.error('Error creating payment session:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류',
      error: error.message
    });
  }
});

app.get('/api/external-payment/traders', async (req, res) => {
  try {
    const apiUrl = `${XTRADERS_API_URL}/api/external-payment/traders`;
    console.log('Fetching traders from:', apiUrl);

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': XTRADERS_API_KEY
      }
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: data.message || '트레이더 목록 조회 실패'
      });
    }

    res.json({
      success: true,
      data: data
    });

  } catch (error) {
    console.error('Error fetching traders:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류',
      error: error.message
    });
  }
});

app.get('/api/external-payment/sessions/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    console.log('Fetching session status for:', sessionId);
    console.log('API URL:', XTRADERS_API_URL);
    console.log('API Key exists:', !!XTRADERS_API_KEY);

    // Fetch from database first
    const dbSession = db.prepare('SELECT * FROM payment_sessions WHERE session_id = ?').get(sessionId);

    const localSession = sessions.get(sessionId);

    const apiUrl = `${XTRADERS_API_URL}/api/external-payment/sessions/${sessionId}`;
    console.log('Requesting:', apiUrl);

    const response = await fetch(
      apiUrl,
      {
        headers: {
          'x-api-key': XTRADERS_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('Response status:', response.status);

    const data = await response.json();
    console.log('Response data:', data);

    // If API returns 401, use database data
    if (response.status === 401) {
      console.log('API returned 401, using database data');
      if (dbSession) {
        return res.json({
          success: true,
          data: {
            sessionId: dbSession.session_id,
            status: dbSession.status,
            orderRef: dbSession.order_ref,
            amount: dbSession.amount,
            fiatAmount: dbSession.fiat_amount,
            paymentUrl: dbSession.payment_url,
            expiresAt: dbSession.expires_at,
            completedAt: dbSession.completed_at,
            createdAt: dbSession.created_at
          }
        });
      } else {
        return res.status(404).json({
          success: false,
          message: '세션을 찾을 수 없습니다'
        });
      }
    }

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: data.message || '세션 조회 실패'
      });
    }

    const mergedData = {
      ...data,
      orderRef: dbSession?.order_ref || localSession?.orderRef || data.orderRef,
      amount: dbSession?.amount || localSession?.amount || data.amount,
      fiatAmount: dbSession?.fiat_amount || localSession?.fiatAmount || data.fiatAmount
    };

    // Update database status if changed
    if (data.status && dbSession && dbSession.status !== data.status) {
      const updateStmt = db.prepare(
        'UPDATE payment_sessions SET status = ?, completed_at = ? WHERE session_id = ?'
      );
      updateStmt.run(
        data.status,
        (data.status === 'completed' || data.status === 'confirmed') ? new Date().toISOString() : null,
        sessionId
      );
    }

    res.json({
      success: true,
      data: mergedData
    });

  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류',
      error: error.message
    });
  }
});

app.post('/api/external-payment/sessions/:sessionId/verify-txid', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { transactionHash } = req.body;

    if (!transactionHash) {
      return res.status(400).json({
        success: false,
        message: '트랜잭션 해시를 입력해주세요'
      });
    }

    const response = await fetch(
      `${XTRADERS_API_URL}/api/external-payment/sessions/${sessionId}/verify-txid`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': XTRADERS_API_KEY
        },
        body: JSON.stringify({ transactionHash })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        message: data.message || '검증 실패'
      });
    }

    res.json({
      success: true,
      data
    });

  } catch (error) {
    console.error('Error verifying transaction:', error);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류',
      error: error.message
    });
  }
});

function verifyWebhookSignature(rawBody, signature, apiKey) {
  const hashedKey = crypto
    .createHash('sha256')
    .update(apiKey)
    .digest('hex');
  
  const expected = crypto
    .createHmac('sha256', hashedKey)
    .update(rawBody)
    .digest('hex');
  
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(signature, 'hex')
    );
  } catch (error) {
    return false;
  }
}

// Manual status update for local testing (without webhook)
app.post('/api/external-payment/sessions/:sessionId/update-status', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { status } = req.body;

    console.log(`Manually updating session ${sessionId} to status: ${status}`);

    // Update database
    const updateStmt = db.prepare(
      'UPDATE payment_sessions SET status = ?, completed_at = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ?'
    );
    updateStmt.run(
      status,
      (status === 'completed' || status === 'confirmed') ? new Date().toISOString() : null,
      sessionId
    );

    // Update memory
    const sessionData = sessions.get(sessionId);
    if (sessionData) {
      sessionData.status = status;
      sessionData.updatedAt = new Date().toISOString();
    }

    res.json({
      success: true,
      message: '상태가 성공적으로 업데이트되었습니다'
    });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({
      success: false,
      message: '상태 업데이트 실패',
      error: error.message
    });
  }
});

app.delete('/api/external-payment/sessions/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Remove from memory
    sessions.delete(sessionId);

    // Remove from database
    const deleteStmt = db.prepare('DELETE FROM payment_sessions WHERE session_id = ?');
    deleteStmt.run(sessionId);

    res.json({
      success: true,
      message: '세션이 성공적으로 삭제되었습니다'
    });
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({
      success: false,
      message: '세션 삭제 실패',
      error: error.message
    });
  }
});

app.post('/webhooks/xtraders', express.json(), (req, res) => {
  try {
    const signature = req.headers['x-xtraders-signature'];
    const event = req.headers['x-xtraders-event'];

    console.log('Webhook headers:', { signature, event });
    console.log('Webhook body:', req.body);

    // Temporarily disable signature verification for debugging
    // if (!signature) {
    //   console.error('Missing signature header');
    //   return res.status(401).send('Missing signature');
    // }

    // const isValid = verifyWebhookSignature(req.body, signature, XTRADERS_API_KEY);

    // if (!isValid) {
    //   console.error('Invalid webhook signature');
    //   return res.status(401).send('Invalid signature');
    // }

    const payload = req.body;

    console.log(`Webhook received: ${event}`, payload);

    const sessionData = sessions.get(payload.sessionId);
    if (sessionData) {
      sessionData.status = payload.status;
      sessionData.lastEvent = event;
      sessionData.updatedAt = new Date().toISOString();
      
      if (payload.transactionHash) {
        sessionData.transactionHash = payload.transactionHash;
      }
    }

    const updateStmt = db.prepare(
      'UPDATE payment_sessions SET status = ?, transaction_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE session_id = ?'
    );
    updateStmt.run(payload.status, payload.transactionHash || null, payload.sessionId);

    if (event === 'session.completed') {
      const completeStmt = db.prepare(
        'UPDATE payment_sessions SET completed_at = CURRENT_TIMESTAMP WHERE session_id = ?'
      );
      completeStmt.run(payload.sessionId);
    }

    switch (event) {
      case 'session.matched':
        console.log(`Session ${payload.sessionId} matched with trader`);
        break;
      
      case 'session.confirmed':
        console.log(`Session ${payload.sessionId} confirmed - fiat transfer stage`);
        break;
      
      case 'session.completed':
        console.log(`Session ${payload.sessionId} completed`);
        console.log(`Transaction Hash: ${payload.transactionHash}`);
        break;
      
      case 'session.expired':
        console.log(`Session ${payload.sessionId} expired`);
        // Delete expired session from database
        try {
          const deleteStmt = db.prepare('DELETE FROM payment_sessions WHERE session_id = ?');
          deleteStmt.run(payload.sessionId);
          console.log(`Deleted expired session: ${payload.sessionId}`);
        } catch (deleteError) {
          console.error(`Error deleting expired session ${payload.sessionId}:`, deleteError);
        }
        break;
      
      case 'session.trade_cancelled':
        console.log(`Trade cancelled for session ${payload.sessionId} - shopper may retry`);
        break;
      
      default:
        console.log(`Unknown event: ${payload.event}`);
    }

    res.sendStatus(200);

  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).send('Internal server error');
  }
});

app.get('/api/sessions', (req, res) => {
  const sessionList = Array.from(sessions.values());
  res.json({
    success: true,
    data: sessionList
  });
});

// Clean up expired sessions periodically
function cleanupExpiredSessions() {
  try {
    const deleteStmt = db.prepare('DELETE FROM payment_sessions WHERE expires_at < ? AND status != \'completed\'');
    const result = deleteStmt.run(new Date().toISOString());
    if (result.changes > 0) {
      console.log(`Cleaned up ${result.changes} expired sessions`);
    }
  } catch (error) {
    console.error('Error cleaning up expired sessions:', error);
  }
}

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Webhook endpoint: http://localhost:${PORT}/webhooks/xtraders`);
  if (process.env.WALLET_MNEMONIC) {
    walletService.startMonitoring();
  } else {
    console.log('[WalletService] WALLET_MNEMONIC not set - monitoring disabled');
  }

  // Run expired session cleanup every 5 minutes
  setInterval(cleanupExpiredSessions, 5 * 60 * 1000);
  console.log('Expired session cleanup scheduled every 5 minutes');
});
