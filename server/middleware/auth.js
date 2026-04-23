const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'xtraders-secret-key-2024';

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({
      success: false,
      message: '토큰이 제공되지 않았습니다'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: '유효하지 않은 토큰입니다'
    });
  }
}

function extractSubdomain(req) {
  // Query param takes priority: ?site=theside
  if (req.query && req.query.site) return req.query.site;

  const host = req.headers.host;
  if (!host) return null;

  // Remove port if present (e.g., test001.localhost:5173 -> test001.localhost)
  const hostWithoutPort = host.split(':')[0];

  // Extract subdomain from host (e.g., test001.domain.com -> test001)
  const parts = hostWithoutPort.split('.');
  if (parts.length >= 2) {
    return parts[0];
  }
  return null;
}

module.exports = { authMiddleware, JWT_SECRET, extractSubdomain };
