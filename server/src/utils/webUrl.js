const MAX_LENGTH = 255; // Size of the link columns in the database

// Returns a web link ready to store, or null when the text is not one.
// "instagram.com/reel/abc" gets https:// in front, so it opens as a link.
function cleanWebUrl(text) {
  const link = text.trim();
  const url = /^https?:\/\//i.test(link) ? link : `https://${link}`;
  if (/\s/.test(url) || url.length > MAX_LENGTH) return null;
  try {
    const { hostname, username, password } = new URL(url);
    return hostname.includes('.') && !username && !password ? url : null;
  } catch {
    return null;
  }
}

module.exports = { cleanWebUrl };
