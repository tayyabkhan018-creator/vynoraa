const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');
const mailer = require('../utils/mailer');
const { passwordProblem } = require('../utils/password');

const TOKEN_VALID_MINUTES = 30;
const RESEND_WAIT_SECONDS = 60;
const INVALID_LINK_MESSAGE = 'This reset link is invalid or has expired. Please request a new one.';

// Only the hash is stored, so a leaked table cannot be used to reset passwords.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function issueResetLink(email) {
  const pool = getPool();
  const [users] = await pool.query("SELECT id, email FROM users WHERE email = ? AND status = 'active'", [email]);
  if (users.length === 0) return;
  const user = users[0];

  const [recent] = await pool.query(
    'SELECT id FROM password_resets WHERE user_id = ? AND created_at > NOW() - INTERVAL ? SECOND LIMIT 1',
    [user.id, RESEND_WAIT_SECONDS]
  );
  if (recent.length > 0) return;

  const token = crypto.randomBytes(32).toString('hex');
  // Requesting a new link cancels any earlier one.
  await pool.query('DELETE FROM password_resets WHERE user_id = ?', [user.id]);
  await pool.query(
    'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, NOW() + INTERVAL ? MINUTE)',
    [user.id, hashToken(token), TOKEN_VALID_MINUTES]
  );

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  await mailer.sendPasswordResetEmail(user.email, `${clientUrl}/reset-password?token=${token}`, TOKEN_VALID_MINUTES);
}

// Request a reset link
function forgotPassword(req, res) {
  const { email } = req.body;
  if (typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ status: 'error', message: 'Email is required.' });
  }

  // Respond before doing the work, so neither the reply nor its timing reveals whether the account exists.
  res.status(200).json({
    status: 'success',
    message: 'If an account exists for this email, a reset link has been sent.',
  });

  return issueResetLink(email.trim().toLowerCase()).catch((error) => {
    console.error('[Password Reset] Failed to issue reset link:', error);
  });
}

// Set a new password using a reset link
async function resetPassword(req, res) {
  const { token, newPassword } = req.body;

  if (typeof token !== 'string' || !token) {
    return res.status(400).json({ status: 'error', message: INVALID_LINK_MESSAGE });
  }

  let connection;
  try {
    connection = await getPool().getConnection();
    await connection.beginTransaction();
    const [rows] = await connection.query(
      `SELECT pr.user_id, u.role FROM password_resets pr
       JOIN users u ON pr.user_id = u.id
       WHERE pr.token_hash = ? AND pr.expires_at > NOW() AND u.status = 'active' FOR UPDATE`,
      [hashToken(token)]
    );
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(400).json({ status: 'error', message: INVALID_LINK_MESSAGE });
    }

    const problem = passwordProblem(newPassword, rows[0].role);
    if (problem) {
      await connection.rollback();
      return res.status(400).json({ status: 'error', message: problem });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await connection.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, rows[0].user_id]);
    await connection.query('DELETE FROM password_resets WHERE user_id = ?', [rows[0].user_id]);
    await connection.commit();

    return res.status(200).json({ status: 'success', message: 'Your password has been reset. You can now sign in.' });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error('[Password Reset] Reset error:', error);
    return res.status(500).json({ status: 'error', message: 'Password reset failed. Please try again.' });
  } finally {
    if (connection) connection.release();
  }
}

module.exports = { forgotPassword, resetPassword };
