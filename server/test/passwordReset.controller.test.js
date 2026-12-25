const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const database = require('../src/config/db');
const mailer = require('../src/utils/mailer');

let pool;
database.getPool = () => pool;
let sent = [];
mailer.sendPasswordResetEmail = async (to, url) => { sent.push({ to, url }); };

const { forgotPassword, resetPassword } = require('../src/controllers/passwordReset.controller');

function createResponse() {
  return {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

function createResetPool(rows) {
  const calls = [];
  const connection = {
    beginTransaction: async () => {},
    query: async (sql, params) => {
      calls.push({ sql, params });
      return sql.startsWith('SELECT') ? [rows] : [{ affectedRows: 1 }];
    },
    commit: async () => { calls.committed = true; },
    rollback: async () => {},
    release: () => {},
  };
  return { calls, getConnection: async () => connection };
}

test('forgotPassword gives the same reply for known and unknown emails', async () => {
  sent = [];
  const inserts = [];
  pool = {
    query: async (sql, params) => {
      if (sql.includes('FROM users')) return [params[0] === 'known@example.com' ? [{ id: 7, email: params[0] }] : []];
      if (sql.startsWith('INSERT')) inserts.push(params);
      return [[]];
    },
  };
  const known = createResponse();
  const unknown = createResponse();
  await forgotPassword({ body: { email: ' Known@example.com ' } }, known);
  await forgotPassword({ body: { email: 'nobody@example.com' } }, unknown);

  assert.equal(known.statusCode, 200);
  assert.deepEqual(known.body, unknown.body);
  assert.equal(sent.length, 1);
  const token = new URL(sent[0].url).searchParams.get('token');
  assert.notEqual(inserts[0][1], token, 'the raw token must not be stored');
});

test('resetPassword rejects an unknown or expired token', async () => {
  pool = createResetPool([]);
  const res = createResponse();
  await resetPassword({ body: { token: 'bad', newPassword: 'Newpass1!' } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(pool.calls.length, 1);
});

test('resetPassword keeps the 12 character minimum for admins', async () => {
  pool = createResetPool([{ user_id: 1, role: 'admin' }]);
  const res = createResponse();
  await resetPassword({ body: { token: 'good', newPassword: 'Short12!' } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(pool.calls.length, 1);
});

test('resetPassword stores the new hash and removes the used token', async () => {
  pool = createResetPool([{ user_id: 7, role: 'business' }]);
  const res = createResponse();
  await resetPassword({ body: { token: 'good', newPassword: 'Newpass1!' } }, res);
  assert.equal(res.statusCode, 200);
  const update = pool.calls.find((call) => call.sql.startsWith('UPDATE users'));
  assert.equal(await bcrypt.compare('Newpass1!', update.params[0]), true);
  assert.ok(pool.calls.some((call) => call.sql.startsWith('DELETE FROM password_resets')));
  assert.equal(pool.calls.committed, true);
});
