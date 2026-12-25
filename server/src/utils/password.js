const MIN_LENGTH = { admin: 12, default: 8 };

// Returns what is wrong with a new password, or null when it is acceptable.
// Keep in step with client/src/utils/password.js.
function passwordProblem(password, role) {
  const minLength = MIN_LENGTH[role] || MIN_LENGTH.default;
  const owner = role === 'admin' ? 'Admin passwords' : 'Password';

  if (typeof password !== 'string' || password.length < minLength) {
    return `${owner} must be at least ${minLength} characters long.`;
  }
  if (!/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9\s]/.test(password)) {
    return `${owner} must include a capital letter, a number and a special character.`;
  }
  // bcrypt ignores everything after 72 bytes
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return `${owner} must be no more than 72 bytes long.`;
  }
  return null;
}

module.exports = { passwordProblem };
