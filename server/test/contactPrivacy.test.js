const assert = require('node:assert/strict');
const test = require('node:test');
const database = require('../src/config/db');

let pool;
database.getPool = () => pool;

const { getCollaborationById } = require('../src/controllers/collaboration.controller');
const { getPaymentLedger } = require('../src/controllers/payment.controller');

const brand = { id: 6, role: 'business' };
const creator = { id: 7, role: 'influencer' };
const admin = { id: 1, role: 'admin' };
const CONTACTS = ['business_email', 'business_phone', 'influencer_email', 'influencer_phone'];

async function call(handler, user) {
  const res = {
    status() { return this; },
    json(body) { this.body = body; return this; },
  };
  await handler({ params: { id: '1' }, query: {}, user }, res, assert.fail);
  return res.body.data;
}

test('only admins receive contact details with a contract', async () => {
  pool = {
    query: async (sql) => {
      if (!sql.includes('FROM collaborations')) return [[]];
      const row = { id: 1, business_user_id: 6, influencer_user_id: 7 };
      for (const field of CONTACTS) row[field] = 'secret';
      return [[row]];
    },
  };
  for (const user of [brand, creator]) {
    const contract = await call(getCollaborationById, user);
    assert.equal(contract.id, 1);
    for (const field of CONTACTS) assert.equal(field in contract, false);
  }
  const contract = await call(getCollaborationById, admin);
  for (const field of CONTACTS) assert.equal(contract[field], 'secret');
});

test("payment history hides the other side's wallet number", async () => {
  pool = {
    query: async () => [[
      { id: 1, user_id: 6, amount: '10', account_number: '03001234567', proof_screenshot_url: '/a.png' },
      { id: 2, user_id: 7, amount: '10', account_number: '03017654321', proof_screenshot_url: null },
    ]],
  };
  const numbers = async (user) => (await call(getPaymentLedger, user)).transactions.map((t) => t.account_number);
  assert.deepEqual(await numbers(brand), ['03001234567', null]);
  assert.deepEqual(await numbers(creator), [null, '03017654321']);
  assert.deepEqual(await numbers(admin), ['03001234567', '03017654321']);
});
