const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const MINUTE = 60 * 1000;

function limiter({ minutes, limit, message, ...options }) {
  return rateLimit({
    windowMs: minutes * MINUTE,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ status: 'error', message }),
    ...options,
  });
}

const byUser = (req) => String(req.user.id);
const byIpAndEmail = (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email || '').trim().toLowerCase().slice(0, 191)}`;

const TOO_MANY_SIGN_INS = 'Too many failed attempts. Please wait 15 minutes and try again.';

module.exports = {
  // Failed attempts only. Many phones can share one address, so the limit for an address is higher.
  signInLimits: [
    limiter({ minutes: 15, limit: 100, message: TOO_MANY_SIGN_INS, skipSuccessfulRequests: true }),
    limiter({ minutes: 15, limit: 10, message: TOO_MANY_SIGN_INS, skipSuccessfulRequests: true, keyGenerator: byIpAndEmail }),
  ],
  googleLimit: limiter({ minutes: 15, limit: 30, message: TOO_MANY_SIGN_INS, skipSuccessfulRequests: true }),
  registerLimit: limiter({ minutes: 60, limit: 30, message: 'Too many sign ups from this connection. Please try again in an hour.' }),
  passwordResetLimit: limiter({ minutes: 15, limit: 20, message: 'Too many password reset attempts. Please try again in 15 minutes.' }),
  // These come after requireAuth
  passwordChangeLimit: limiter({ minutes: 15, limit: 10, message: TOO_MANY_SIGN_INS, skipSuccessfulRequests: true, keyGenerator: byUser }),
  uploadLimit: limiter({ minutes: 15, limit: 30, message: 'Too many uploads. Please try again in 15 minutes.', keyGenerator: byUser }),
  messageLimit: limiter({ minutes: 1, limit: 30, message: 'You are sending messages too quickly. Please wait a minute.', keyGenerator: byUser }),
};
