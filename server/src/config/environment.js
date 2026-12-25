const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[?::1\]?)$/i;
const MIN_SECRET_LENGTH = 32;
const DEV_SECRET = 'vynora_dev_only_secret';

function isLocalClient() {
  try {
    return LOCAL_HOST.test(new URL(process.env.CLIENT_URL || 'http://localhost:5173').hostname);
  } catch {
    return false;
  }
}

// A site with a real web address counts as live even if NODE_ENV was forgotten
function isLiveSite() {
  return process.env.NODE_ENV === 'production' || !isLocalClient();
}

// Reads a signing key. The examples in the public repository would let anyone sign in as an admin,
// so a live site refuses to start with one of them, or with a short key.
function getSecret(name) {
  const value = process.env[name]?.trim() || '';
  if (isLiveSite() && (value.length < MIN_SECRET_LENGTH || /^vynora_|replace/i.test(value))) {
    throw new Error(
      `${name} in server/.env must be a private random key on a live site. Create one with "npm run secret" in the server folder.`
    );
  }
  return value || DEV_SECRET;
}

module.exports = { isLiveSite, getSecret };
