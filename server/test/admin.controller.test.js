const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const database = require('../src/config/db');

let pool;
database.getPool = () => pool;

const { createAdmin, deletePayments, deleteUsers, getAdmins, getOverviewDetails } = require('../src/controllers/admin.controller');

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('deleteUsers rejects malformed IDs without opening a database connection', async () => {
  pool = null;
  const res = createResponse();

  await deleteUsers({ body: { userIds: ['1'] } }, res, assert.fail);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.status, 'error');
});

test('deleteUsers deletes selected non-admin accounts and audits each deletion', async () => {
  const calls = [];
  let committed = false;
  const connection = {
    beginTransaction: async () => {},
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes('SELECT id, email, role FROM users')) {
        return [[
          { id: 11, email: 'brand@example.com', role: 'business' },
          { id: 12, email: 'creator@example.com', role: 'influencer' },
        ]];
      }
      if (sql.startsWith('DELETE FROM users')) return [{ affectedRows: 2 }];
      return [{ affectedRows: 1 }];
    },
    commit: async () => {
      committed = true;
    },
    rollback: async () => {},
    release: () => {},
  };
  pool = { getConnection: async () => connection };
  const res = createResponse();

  await deleteUsers({ body: { userIds: [11, 12] }, user: { id: 99 } }, res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.data.deletedUserIds, [11, 12]);
  assert.equal(calls.filter(({ sql }) => sql.startsWith('INSERT INTO admin_audit_logs')).length, 2);
  const deleteQuery = calls.find(({ sql }) => sql.startsWith('DELETE FROM users'));
  assert.match(deleteQuery.sql, /role IN \('business', 'influencer'\)/);
  assert.deepEqual(deleteQuery.params, [11, 12]);
  assert.equal(committed, true);
});

test('deleteUsers rejects admin or missing IDs and rolls back without deleting', async () => {
  let rolledBack = false;
  let deleted = false;
  const connection = {
    beginTransaction: async () => {},
    query: async (sql) => {
      if (sql.includes('SELECT id, email, role FROM users')) return [[]];
      if (sql.startsWith('DELETE FROM users')) deleted = true;
      return [{ affectedRows: 1 }];
    },
    commit: async () => {},
    rollback: async () => {
      rolledBack = true;
    },
    release: () => {},
  };
  pool = { getConnection: async () => connection };
  const res = createResponse();

  await deleteUsers({ body: { userIds: [99] }, user: { id: 100 } }, res, assert.fail);

  assert.equal(res.statusCode, 400);
  assert.equal(rolledBack, true);
  assert.equal(deleted, false);
});

test('createAdmin hashes the password, creates an admin, and records the action', async () => {
  const calls = [];
  let committed = false;
  const connection = {
    beginTransaction: async () => {},
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.startsWith('INSERT INTO users')) return [{ insertId: 21 }];
      if (sql.startsWith('SELECT id, email, status, created_at')) {
        return [[{ id: 21, email: 'new.admin@example.com', status: 'active', created_at: '2026-01-01' }]];
      }
      return [{ affectedRows: 1 }];
    },
    commit: async () => {
      committed = true;
    },
    rollback: async () => {},
    release: () => {},
  };
  pool = { getConnection: async () => connection };
  const res = createResponse();

  await createAdmin(
    { body: { email: ' New.Admin@example.com ', password: 'A-strong-password-12' }, user: { id: 7 } },
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body.data.admin, {
    id: 21,
    email: 'new.admin@example.com',
    status: 'active',
    created_at: '2026-01-01',
  });
  const userInsert = calls.find(({ sql }) => sql.startsWith('INSERT INTO users'));
  assert.equal(userInsert.params[2], 'admin');
  assert.equal(await bcrypt.compare('A-strong-password-12', userInsert.params[1]), true);
  assert.equal(calls.filter(({ sql }) => sql.startsWith('INSERT INTO admin_audit_logs')).length, 1);
  assert.equal(committed, true);
});

test('createAdmin returns a conflict for a duplicate email', async () => {
  let rolledBack = false;
  const connection = {
    beginTransaction: async () => {},
    query: async () => {
      const error = new Error('Duplicate email');
      error.code = 'ER_DUP_ENTRY';
      throw error;
    },
    commit: async () => {},
    rollback: async () => {
      rolledBack = true;
    },
    release: () => {},
  };
  pool = { getConnection: async () => connection };
  const res = createResponse();

  await createAdmin(
    { body: { email: 'admin@example.com', password: 'A-strong-password-12' }, user: { id: 7 } },
    res,
    assert.fail
  );

  assert.equal(res.statusCode, 409);
  assert.equal(rolledBack, true);
});

test('getAdmins returns only public admin account fields', async () => {
  let query;
  pool = {
    query: async (sql) => {
      query = sql;
      return [[{ id: 7, email: 'admin@example.com', status: 'active', created_at: '2026-01-01' }]];
    },
  };
  const res = createResponse();

  await getAdmins({}, res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.doesNotMatch(query, /password_hash/);
  assert.deepEqual(res.body.data.admins[0], {
    id: 7,
    email: 'admin@example.com',
    status: 'active',
    created_at: '2026-01-01',
  });
});

test('deletePayments needs the typed confirmation', async () => {
  pool = null;
  const res = createResponse();
  await deletePayments({ body: {}, user: { id: 7 } }, res, assert.fail);
  assert.equal(res.statusCode, 400);
});

test('deletePayments removes only payments and records the action', async () => {
  const calls = [];
  let committed = false;
  const connection = {
    beginTransaction: async () => {},
    query: async (sql, params) => {
      calls.push({ sql, params });
      return [{ affectedRows: 6 }];
    },
    commit: async () => { committed = true; },
    rollback: async () => {},
    release: () => {},
  };
  pool = { getConnection: async () => connection };
  const res = createResponse();

  await deletePayments({ body: { confirm: 'DELETE' }, user: { id: 7 } }, res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.deletedCount, 6);
  const deletes = calls.filter(({ sql }) => sql.startsWith('DELETE'));
  assert.equal(deletes.length, 1);
  assert.match(deletes[0].sql, /^DELETE FROM payments WHERE status != 'pending' AND NOT \(type = 'escrow_hold'/);
  assert.equal(calls[1].params[1], 'PAYMENTS_DELETED');
  assert.equal(committed, true);
});

test('deletePayments with chosen ids deletes only those', async () => {
  const calls = [];
  pool = {
    getConnection: async () => ({
      beginTransaction: async () => {},
      query: async (sql, params) => {
        calls.push({ sql, params });
        return [{ affectedRows: 2 }];
      },
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
    }),
  };
  const res = createResponse();
  await deletePayments({ body: { paymentIds: [3, 5] }, user: { id: 7 } }, res, assert.fail);
  assert.equal(res.body.data.deletedCount, 2);
  assert.match(calls[0].sql, /^DELETE FROM payments WHERE status != 'pending' .* AND id IN \(\?\)$/);
  assert.deepEqual(calls[0].params, [[3, 5]]);
});

test('deletePayments never deletes everything because of a bad selection', async () => {
  pool = null;
  for (const paymentIds of [[], null, 'all', [0], ['1']]) {
    const res = createResponse();
    await deletePayments({ body: { paymentIds, confirm: 'DELETE' }, user: { id: 7 } }, res, assert.fail);
    assert.equal(res.statusCode, 400);
  }
});

test('getOverviewDetails rejects unknown sections without querying', async () => {
  pool = null;
  for (const section of ['payments', 'constructor']) {
    const res = createResponse();
    await getOverviewDetails({ params: { section } }, res, assert.fail);
    assert.equal(res.statusCode, 404);
  }
});

test('getOverviewDetails adds related records for accounts but not for proofs', async () => {
  let queries = 0;
  pool = {
    query: async () => {
      queries += 1;
      return [[{ id: queries }]];
    },
  };

  const accounts = createResponse();
  await getOverviewDetails({ params: { section: 'accounts' } }, accounts, assert.fail);
  assert.deepEqual(accounts.body.data, { items: [{ id: 1 }], related: [{ id: 2 }] });

  const proofs = createResponse();
  await getOverviewDetails({ params: { section: 'proofs' } }, proofs, assert.fail);
  assert.deepEqual(proofs.body.data, { items: [{ id: 3 }], related: [] });
});

test('getOverviewDetails lists only the payment type each card counts', async () => {
  const types = { revenue: 'subscription_fee', escrow: 'escrow_hold', payouts: 'escrow_release' };
  for (const [section, type] of Object.entries(types)) {
    const calls = [];
    pool = {
      query: async (sql, params) => {
        calls.push({ sql, params });
        return [[]];
      },
    };
    await getOverviewDetails({ params: { section } }, createResponse(), assert.fail);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].params, [type]);
    assert.match(calls[0].sql, /p\.status = 'successful'/);
  }
});
