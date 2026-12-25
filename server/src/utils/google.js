const { OAuth2Client } = require('google-auth-library');

const client = new OAuth2Client();

function getGoogleClientId() {
  return process.env.GOOGLE_CLIENT_ID?.trim() || null;
}

// Checks the signature, audience, issuer and expiry of a Google ID token.
// Returns the Google account, or null if the token cannot be trusted.
async function verifyGoogleCredential(credential) {
  const audience = getGoogleClientId();
  if (!audience || typeof credential !== 'string' || !credential) return null;

  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience });
    const { sub, email, email_verified: emailVerified, name } = ticket.getPayload();
    if (!email || !emailVerified) return null;
    return { sub, email: email.trim().toLowerCase(), name: name || '' };
  } catch (error) {
    console.error('[Google] Could not verify sign in:', error.message);
    return null;
  }
}

module.exports = { getGoogleClientId, verifyGoogleCredential };
