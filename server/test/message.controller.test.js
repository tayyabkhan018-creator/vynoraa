const assert = require('node:assert/strict');
const test = require('node:test');
const database = require('../src/config/db');

let pool;
database.getPool = () => pool;

const messages = require('../src/controllers/message.controller');

const admin = { id: 1, role: 'admin' };
const brand = { id: 6, role: 'business' };

function createResponse() {
  return {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

function createPool() {
  const calls = [];
  return {
    calls,
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.startsWith('INSERT')) return [{ insertId: 4 }];
      if (sql.includes("u.role != 'admin'")) return [[{ user_id: 6, role: 'business', name: 'iphoneshops' }]];
      return [[{ id: 4, message_text: 'Hello' }]];
    },
  };
}

async function call(handler, req) {
  pool = createPool();
  const res = createResponse();
  await handler(req, res, assert.fail);
  return res;
}

test('an admin can message any brand or creator', async () => {
  const res = await call(messages.sendSupportMessage, { params: { userId: '6' }, body: { message_text: ' Hello ' }, user: admin });
  assert.equal(res.statusCode, 201);
  assert.deepEqual(pool.calls.find(({ sql }) => sql.startsWith('INSERT')).params, [6, 1, 'Hello']);
});

test("a brand cannot read or write in someone else's admin conversation", async () => {
  const other = { params: { userId: '7' }, body: { message_text: 'Hi' }, user: brand };
  assert.equal((await call(messages.getSupportMessages, other)).statusCode, 404);
  assert.equal(pool.calls.length, 0);
  assert.equal((await call(messages.sendSupportMessage, other)).statusCode, 404);
  assert.equal(pool.calls.length, 0);
});

test('empty messages are rejected', async () => {
  const res = await call(messages.sendSupportMessage, { params: { userId: '6' }, body: { message_text: '  ' }, user: admin });
  assert.equal(res.statusCode, 400);
});

test('an admin looking at a contract conversation does not mark it as read', async () => {
  await call(messages.getCollaborationMessages, { params: { collaborationId: '1' }, user: admin });
  assert.equal(pool.calls.some(({ sql }) => sql.includes('SET is_read')), false);
});

// A contract between brand 6 and creator 7, where the sender's last messages are `recent` (newest first)
async function sendContractMessage(message_text, user, recent = []) {
  const calls = [];
  pool = {
    calls,
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.startsWith('INSERT')) return [{ insertId: 4 }];
      if (sql.includes('FROM collaborations')) return [[{ id: 1, business_user_id: 6, influencer_user_id: 7 }]];
      if (sql.startsWith('SELECT message_text')) return [recent.map((text) => ({ message_text: text }))];
      return [[{ id: 4 }]];
    },
  };
  const res = createResponse();
  await messages.sendMessage({ params: { collaborationId: '1' }, body: { message_text }, user }, res, assert.fail);
  return { res, inserts: calls.filter(({ sql }) => sql.startsWith('INSERT')) };
}

test('a phone number is not sent and is recorded for the admins', async () => {
  const { res, inserts } = await sendContractMessage('Call 0300/123-4567', brand);
  assert.equal(res.statusCode, 422);
  assert.equal(inserts.length, 1);
  assert.match(inserts[0].sql, /INTO blocked_messages/);
  assert.deepEqual(inserts[0].params, ['1', 6, 'phone', 'Call 0300/123-4567']);
});

test('a phone number split over several messages is blocked', async () => {
  const { res, inserts } = await sendContractMessage('4567', { id: 7, role: 'influencer' }, ['123', '0300', 'Hello']);
  assert.equal(res.statusCode, 422);
  assert.equal(inserts[0].params[3], '0300\n123\n4567');
});

test('ordinary contract messages and admin messages are sent', async () => {
  for (const [text, user, recent] of [
    ['Budget is Rs 18,000', brand, ['Deadline 03/12/2026']],
    ['Thanks', brand, ['0300 1234567']],
    ['Write to help@vynora.pk', admin, []],
  ]) {
    const { res, inserts } = await sendContractMessage(text, user, recent);
    assert.equal(res.statusCode, 201);
    assert.match(inserts[0].sql, /INTO messages/);
  }
});
