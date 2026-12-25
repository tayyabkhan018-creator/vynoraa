// Keep in step with server/src/utils/password.js, which has the final say.
export const PASSWORD_RULES = [
  { label: '8 or more characters', test: (password) => password.length >= 8 },
  { label: 'A capital letter', test: (password) => /[A-Z]/.test(password) },
  { label: 'A number', test: (password) => /[0-9]/.test(password) },
  { label: 'A special character, like ! or @', test: (password) => /[^A-Za-z0-9\s]/.test(password) },
];

export function isStrongPassword(password) {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}

export const WEAK_PASSWORD_MESSAGE =
  'Choose a password with 8 or more characters, a capital letter, a number and a special character.';
