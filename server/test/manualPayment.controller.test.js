const assert = require('node:assert/strict');
const test = require('node:test');
const database = require('../src/config/db');

let pool;
database.getPool = () => pool;

const {
  submitPayment,
  setPayoutAccount,
  reviewPayment,
  markPayoutPaid,
  refundDeposit,
} = require('../src/controllers/manualPayment.controller');
const { reviewDeliverable, submitDeliverable } = require('../src/controllers/collaboration.controller');
const { cleanPayoutAccount } = require('../src/utils/payoutAccount');
const { simulateCheckout } = require('../src/controllers/payment.controller');

process.env.PAYMENT_JAZZCASH_NUMBER = '0300 0000000';
process.env.PAYMENT_EASYPAISA_NUMBER = '';
process.env.PAYMENT_BANK_ACCOUNT = '';

// `answers` maps a piece of SQL to the rows it returns
async function run(action, req, answers = {}) {
  const calls = [];
  let committed = false;
  const query = async (sql, params) => {
    calls.push({ sql, params });
    const key = Object.keys(answers).find((text) => sql.includes(text));
    if (answers[key] instanceof Error) throw answers[key];
    return [key ? answers[key] : []];
  };
  pool = {
    query,
    getConnection: async () => ({
      beginTransaction: async () => {},
      commit: async () => {
        committed = true;
      },
      rollback: async () => {},
      release: () => {},
      query,
    }),
  };
  const res = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  await action({ user: { id: 7 }, params: { id: 3 }, ...req }, res, assert.fail);
  return { status: res.statusCode, committed, ran: (text) => calls.find(({ sql }) => sql.includes(text)) };
}

const PLAN = { 'FROM subscription_plans': [{ id: 1, name: 'Business Monthly', price_monthly: '3000.00' }] };
const BUSINESS = { 'FROM business_profiles WHERE': [{ id: 4 }] };
const payment = {
  payment_method: 'JazzCash',
  reference_id: ' 0123 456789 ',
  proof_screenshot_url: '/uploads/img-abc-123.png',
};

test('a plan payment waits for an admin and does not start the plan', async () => {
  const result = await run(submitPayment, { body: { ...payment, amount: 1 } }, { ...PLAN, ...BUSINESS });
  assert.equal(result.status, 201);
  assert.match(result.ran('INSERT INTO payments').sql, /'pending'/);
  assert.deepEqual(result.ran('INSERT INTO payments').params, [
    7,
    null,
    '3000.00',
    'subscription_fee',
    'JazzCash',
    payment.proof_screenshot_url,
    '0123456789',
  ]);
  assert.equal(result.ran('business_subscriptions'), undefined);
});

test('a plan payment needs an offered method, a transaction ID and an uploaded screenshot', async () => {
  for (const wrong of [
    { payment_method: 'EasyPaisa' },
    { reference_id: '12' },
    { reference_id: undefined },
    { proof_screenshot_url: 'https://other.site/a.png' },
    { proof_screenshot_url: '' },
  ]) {
    pool = null;
    const result = await run(submitPayment, { body: { ...payment, ...wrong } });
    assert.equal(result.status, 400, JSON.stringify(wrong));
  }
});

test('a second waiting payment and a reused transaction ID are refused', async () => {
  const second = await run(submitPayment, { body: payment }, { ...PLAN, ...BUSINESS, "status = 'pending'": [{ id: 1 }] });
  assert.equal(second.status, 409);

  const duplicate = Object.assign(new Error('Duplicate'), { code: 'ER_DUP_ENTRY' });
  const reused = await run(submitPayment, { body: payment }, { ...PLAN, ...BUSINESS, 'INSERT INTO payments': duplicate });
  assert.equal(reused.status, 409);
  assert.equal(reused.committed, false);
});

const waiting = { id: 3, user_id: 9, amount: '3000.00', reference_id: 'ABC123456', type: 'subscription_fee', status: 'pending', business_id: 4, company_name: 'T' };

test('approving starts the plan, rejecting tells the business why', async () => {
  const approved = await run(reviewPayment, { body: { action: 'approve' } }, { ...PLAN, 'FROM payments p': [waiting] });
  assert.equal(approved.status, 200);
  assert.ok(approved.ran('INSERT INTO business_subscriptions'));
  assert.ok(approved.ran('INSERT INTO admin_audit_logs'));

  const rejected = await run(reviewPayment, { body: { action: 'reject', reason: 'No money arrived' } }, { 'FROM payments p': [waiting] });
  assert.equal(rejected.status, 200);
  assert.equal(rejected.ran('business_subscriptions'), undefined);
  assert.match(rejected.ran('INSERT INTO support_messages').params[2], /No money arrived/);
});

test('a payment is reviewed once, and rejecting needs a reason', async () => {
  const again = await run(reviewPayment, { body: { action: 'approve' } }, { ...PLAN, 'FROM payments p': [{ ...waiting, status: 'successful' }] });
  assert.equal(again.status, 409);
  assert.equal(again.ran('INSERT'), undefined);
  assert.equal((await run(reviewPayment, { body: { action: 'reject' } })).status, 400);
});

test('the demo checkout cannot start a plan once real payments are on', async () => {
  const result = await run(simulateCheckout, { body: { type: 'subscription_fee' } }, { ...PLAN, ...BUSINESS });
  assert.equal(result.status, 403);
});

const contract = { id: 3, agreed_rate: '5000.00', status: 'in_progress' };

test('a deposit is charged at the agreed rate, once, for an open contract of the business', async () => {
  const body = { ...payment, collaboration_id: 3, amount: 1 };
  const sent = await run(submitPayment, { body }, { 'FROM collaborations': [contract] });
  assert.equal(sent.status, 201);
  assert.deepEqual(sent.ran('INSERT INTO payments').params.slice(0, 4), [7, 3, '5000.00', 'escrow_hold']);

  assert.equal((await run(submitPayment, { body })).status, 404);
  const closed = await run(submitPayment, { body }, { 'FROM collaborations': [{ ...contract, status: 'completed' }] });
  assert.equal(closed.status, 409);
  const twice = await run(submitPayment, { body }, { 'FROM collaborations': [contract], "status != 'failed'": [{ id: 1 }] });
  assert.equal(twice.status, 409);
});

test('approving a deposit does not start a plan', async () => {
  const deposit = { ...waiting, type: 'escrow_hold' };
  const result = await run(reviewPayment, { body: { action: 'approve' } }, { ...PLAN, 'FROM payments p': [deposit] });
  assert.equal(result.status, 200);
  assert.equal(result.ran('business_subscriptions'), undefined);
});

test('a creator cannot send proof before the deposit is approved', async () => {
  const answers = {
    'FROM influencer_profiles': [{ id: 5 }],
    'FROM collaborations': [{ id: 3, influencer_id: 5, status: 'in_progress' }],
  };
  const body = { submission_url: 'https://instagram.com/reel/abc' };
  const early = await run(submitDeliverable, { body }, answers);
  assert.equal(early.status, 409);
  assert.equal(early.ran('INSERT INTO deliverables'), undefined);
});

test('approved work waits for a payout only when the deposit was real', async () => {
  for (const [deposits, status] of [[[{ id: 1 }], 'pending'], [[], 'successful']]) {
    const result = await run(reviewDeliverable, { body: { action: 'approve' } }, {
      'FROM business_profiles': [{ id: 4 }],
      'c.accepted_influencers': [{ id: 3, business_id: 4, campaign_id: 8, status: 'submitted' }],
      'COUNT(*)': [{ active_count: 1 }],
      'proof_screenshot_url IS NOT NULL': deposits,
      'creator_user_id': [{ agreed_rate: '5000.00', creator_user_id: 9 }],
    });
    assert.equal(result.status, 200);
    assert.equal(result.ran('INSERT INTO payments').params[3], status);
  }
});

test('payout accounts are checked and cleaned', () => {
  assert.equal(cleanPayoutAccount('JazzCash', '+92 300-1234567'), '03001234567');
  assert.equal(cleanPayoutAccount('EasyPaisa', '0300 1234567'), '03001234567');
  assert.equal(cleanPayoutAccount('Bank Transfer', 'pk00 test 0000 0000 0000 0000'), 'PK00TEST0000000000000000');
  for (const [method, account] of [['JazzCash', '12345'], ['Bank Transfer', '4111111111111111'], ['Cash', '03001234567'], ['JazzCash']]) {
    assert.equal(cleanPayoutAccount(method, account), null);
  }
});

test("a creator can only set the account of their own waiting payout", async () => {
  const body = { payment_method: 'JazzCash', account_number: '03001234567' };
  const result = await run(setPayoutAccount, { body }, { 'UPDATE payments': { affectedRows: 0 } });
  assert.equal(result.status, 404);
  assert.deepEqual(result.ran('UPDATE payments').params, ['JazzCash', '03001234567', 3, 7]);
});

test('a payout is recorded once, and only to the account the admin saw', async () => {
  const payout = { id: 3, user_id: 9, amount: '5000.00', status: 'pending', payment_method: 'JazzCash', account_number: '03001234567' };
  const pay = (row, account_number = '03001234567') =>
    run(markPayoutPaid, { body: { reference_id: 'PAID12345', account_number } }, { 'FROM payments': [row] });

  const paid = await pay(payout);
  assert.equal(paid.status, 200);
  assert.ok(paid.ran('UPDATE payments'));
  assert.ok(paid.ran('INSERT INTO support_messages'));
  for (const refused of [
    await pay({ ...payout, status: 'successful' }),
    await pay(payout, '03007654321'),
  ]) {
    assert.equal(refused.status, 409);
    assert.equal(refused.ran('UPDATE payments'), undefined);
  }
});

test('an admin can enter the account when the creator has not', async () => {
  const payout = { id: 3, user_id: 9, amount: '5000.00', status: 'pending', payment_method: 'Not chosen yet', account_number: null };
  const pay = (account_number) =>
    run(markPayoutPaid, { body: { reference_id: 'PAID12345', payment_method: 'EasyPaisa', account_number } }, { 'FROM payments': [payout] });

  const paid = await pay('0300 1234567');
  assert.equal(paid.status, 200);
  assert.deepEqual(paid.ran('UPDATE payments').params, ['EasyPaisa', '03001234567', 'PAID12345', 3]);
  const missing = await pay('');
  assert.equal(missing.status, 400);
  assert.equal(missing.ran('UPDATE payments'), undefined);
});

test('a refund closes the contract, and finished contracts cannot be refunded', async () => {
  const body = { reference_id: 'REFUND123', reason: 'Creator is ill' };
  const open = { id: 3, status: 'submitted', business_user_id: 7, creator_user_id: 9, title: 'T' };
  const deposit = { 'FROM payments': [{ amount: '5000.00', payment_method: 'JazzCash' }] };

  const refunded = await run(refundDeposit, { body }, { 'FROM collaborations': [open], ...deposit });
  assert.equal(refunded.status, 201);
  assert.match(refunded.ran('UPDATE collaborations').sql, /'cancelled'/);

  const finished = await run(refundDeposit, { body }, { 'FROM collaborations': [{ ...open, status: 'completed' }], ...deposit });
  assert.equal(finished.status, 409);
  const demo = await run(refundDeposit, { body }, { 'FROM collaborations': [open] });
  assert.equal(demo.status, 409);
});
