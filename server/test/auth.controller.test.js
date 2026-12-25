const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const database = require('../src/config/db');
const google = require('../src/utils/google');
const { passwordProblem } = require('../src/utils/password');

let pool;
database.getPool = () => pool;
let account;
google.verifyGoogleCredential = async () => account;

const { googleSignIn, register } = require('../src/controllers/auth.controller');

function createResponse() {
  return {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    cookie(name) { this.cookieName = name; return this; },
  };
}

function createPool(users) {
  const calls = [];
  const query = async (sql, params) => {
    calls.push({ sql, params });
    if (sql.includes('FROM users')) return [users];
    if (sql.startsWith('INSERT')) return [{ insertId: 9 }];
    return [[]];
  };
  const connection = {
    query, beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release: () => {},
  };
  return { calls, query, getConnection: async () => connection };
}

const fatima = { sub: 'g-1', email: 'fatima@gmail.com', name: 'Fatima Khan' };
const existing = (extra) => ({
  id: 3, email: fatima.email, role: 'influencer', status: 'active', google_sub: null,
  password_hash: bcrypt.hashSync('Correct1!', 4), ...extra,
});

async function signIn(users, body = {}) {
  account = fatima;
  pool = createPool(users);
  const res = createResponse();
  await googleSignIn({ body: { credential: 'token', ...body } }, res);
  return res;
}

test('passwordProblem enforces length, capital, number and special character', () => {
  for (const bad of ['Ab1!', 'abcdefg1!', 'Abcdefgh!', 'Abcdefg1', 'Abcdefg1 ', undefined, 12345678]) {
    assert.ok(passwordProblem(bad), String(bad));
  }
  assert.equal(passwordProblem('Abcdef1!'), null);
  assert.ok(passwordProblem('Abcdef1!', 'admin'));
  assert.equal(passwordProblem('Abcdefghij1!', 'admin'), null);
});

test('googleSignIn rejects a token Google does not confirm', async () => {
  account = null;
  const res = createResponse();
  await googleSignIn({ body: { credential: 'forged' } }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(res.cookieName, undefined);
});

test('googleSignIn sends a new visitor to finish their profile', async () => {
  const res = await signIn([]);
  assert.deepEqual(res.body.data, { next: 'profile', email: fatima.email, name: fatima.name });
  assert.equal(res.cookieName, undefined);
});

test('googleSignIn signs in a connected account', async () => {
  const res = await signIn([existing({ google_sub: 'g-1' })]);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.user.id, 3);
  assert.ok(res.cookieName);
});

test('googleSignIn needs the password before connecting an existing account', async () => {
  const ask = await signIn([existing()]);
  assert.equal(ask.body.data.next, 'password');
  assert.equal(ask.cookieName, undefined);

  const wrong = await signIn([existing()], { password: 'Wrong123!' });
  assert.equal(wrong.statusCode, 401);
  assert.equal(pool.calls.some((call) => call.sql.startsWith('UPDATE')), false);

  const right = await signIn([existing()], { password: 'Correct1!' });
  assert.equal(right.statusCode, 200);
  assert.deepEqual(pool.calls.find((call) => call.sql.startsWith('UPDATE')).params, ['g-1', 3]);
});

test('googleSignIn refuses suspended and admin accounts', async () => {
  assert.equal((await signIn([existing({ google_sub: 'g-1', status: 'suspended' })])).statusCode, 403);
  assert.equal((await signIn([existing({ role: 'admin' })], { password: 'Correct1!' })).statusCode, 403);
});

test('register with Google uses the email Google confirmed, not the one in the request', async () => {
  account = fatima;
  pool = createPool([]);
  const res = createResponse();
  await register({
    body: {
      google_credential: 'token', email: 'someone@else.com', role: 'influencer',
      full_name: 'Fatima Khan', username: 'fatima', city: 'Lahore', niche: 'Fashion',
    },
  }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(pool.calls.find((call) => call.sql.startsWith('INSERT INTO users')).params[0], fatima.email);
  assert.deepEqual(pool.calls.find((call) => call.sql.startsWith('UPDATE users SET google_sub')).params, ['g-1', 9]);
});

test('register rejects a weak password', async () => {
  pool = createPool([]);
  const res = createResponse();
  await register({ body: { email: 'a@b.pk', password: 'password', role: 'business' } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(pool.calls.length, 0);
});
