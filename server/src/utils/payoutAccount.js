const MOBILE_WALLET = /^03\d{9}$/;
const IBAN = /^PK\d{2}[A-Z]{4}[A-Z0-9]{16}$/;

// Returns the account a creator wants to be paid to, ready to store, or null when it is not a valid one
function cleanPayoutAccount(method, account) {
  const text = String(account || '').replace(/[\s-]/g, '').toUpperCase();
  if (method === 'Bank Transfer') return IBAN.test(text) ? text : null;
  if (method !== 'JazzCash' && method !== 'EasyPaisa') return null;
  const mobile = text.replace(/^(\+?92)(?=3)/, '0');
  return MOBILE_WALLET.test(mobile) ? mobile : null;
}

module.exports = { cleanPayoutAccount };
