const nodemailer = require('nodemailer');

let transporter = null;

function isMailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

async function sendPasswordResetEmail(to, resetUrl, validMinutes) {
  if (!isMailConfigured()) {
    // Without SMTP settings, local development prints the link instead of emailing it.
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Mailer] SMTP is not configured. Password reset link for ${to}:\n${resetUrl}`);
    } else {
      console.error('[Mailer] SMTP is not configured. Password reset email was not sent.');
    }
    return;
  }

  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || `VYNORA <${process.env.SMTP_USER}>`,
    to,
    subject: 'Reset your VYNORA password',
    text: `We received a request to reset your VYNORA password.\n\nChoose a new password here:\n${resetUrl}\n\nThis link works once and expires in ${validMinutes} minutes. If you did not ask for this, you can ignore this email and your password will stay the same.`,
    html: `<p>We received a request to reset your VYNORA password.</p>
<p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#2b2350;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600">Choose a new password</a></p>
<p>This link works once and expires in ${validMinutes} minutes. If you did not ask for this, you can ignore this email and your password will stay the same.</p>`,
  });
}

module.exports = { sendPasswordResetEmail };
