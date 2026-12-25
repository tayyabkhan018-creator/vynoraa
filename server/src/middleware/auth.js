const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');
const { getSecret } = require('../config/environment');
const { getActiveSubscription } = require('../utils/subscription');

const JWT_SECRET = getSecret('JWT_SECRET');
const TOKEN_COOKIE_NAME = 'vynora_token';

// Middleware to verify session token in HttpOnly cookie
async function requireAuth(req, res, next) {
  try {
    const token = req.cookies[TOKEN_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'Authentication required. Please log in.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      res.clearCookie(TOKEN_COOKIE_NAME);
      return res.status(401).json({
        status: 'error',
        message: 'Session expired or invalid. Please log in again.',
      });
    }

    // Verify user is still active in database
    const pool = getPool();
    const [rows] = await pool.query('SELECT id, email, role, status FROM users WHERE id = ?', [decoded.id]);
    
    if (rows.length === 0 || rows[0].status === 'suspended') {
      res.clearCookie(TOKEN_COOKIE_NAME);
      return res.status(403).json({
        status: 'error',
        message: rows.length === 0 ? 'Account not found.' : 'Account suspended. Contact administration.',
      });
    }

    req.user = {
      id: rows[0].id,
      email: rows[0].email,
      role: rows[0].role,
      status: rows[0].status,
    };

    next();
  } catch (error) {
    console.error('[Auth Middleware] Verification error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Authentication service error.',
    });
  }
}

// Role-based authorization guard
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied: You do not have permission for this resource.',
      });
    }
    next();
  };
}

// Business guard: blocks business actions until the monthly registration fee is paid
async function requireActiveSubscription(req, res, next) {
  try {
    if (req.user?.role !== 'business') return next();
    const sub = await getActiveSubscription(getPool(), req.user.id);
    if (!sub) {
      return res.status(402).json({
        status: 'error',
        message: 'Your business subscription is inactive. Please pay the PKR 3,000 monthly registration fee to continue.',
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}

// Helper to set HttpOnly session cookie
function setAuthCookie(res, userPayload) {
  const token = jwt.sign(
    { id: userPayload.id, role: userPayload.role, email: userPayload.email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.cookie(TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  });
}

// Helper to clear session cookie
function clearAuthCookie(res) {
  res.clearCookie(TOKEN_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

module.exports = {
  requireAuth,
  requireRole,
  requireActiveSubscription,
  setAuthCookie,
  clearAuthCookie,
};
