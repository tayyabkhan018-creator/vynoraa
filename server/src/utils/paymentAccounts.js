// The accounts brands send plan payments to, from server/.env.
// While none is set, the checkout stays a demo that moves no money.
function getPaymentAccounts() {
  const name = process.env.PAYMENT_ACCOUNT_NAME?.trim() || '';
  return [
    { method: 'JazzCash', number: process.env.PAYMENT_JAZZCASH_NUMBER },
    { method: 'EasyPaisa', number: process.env.PAYMENT_EASYPAISA_NUMBER },
    { method: 'Bank Transfer', number: process.env.PAYMENT_BANK_ACCOUNT },
  ]
    .filter(({ number }) => number?.trim())
    .map(({ method, number }) => ({ method, number: number.trim(), name }));
}

module.exports = { getPaymentAccounts };
