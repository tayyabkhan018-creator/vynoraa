const assert = require('node:assert/strict');
const test = require('node:test');
const database = require('../src/config/db');

let pool;
database.getPool = () => pool;

const { getSecret, isLiveSite } = require('../src/config/environment');
const { cleanWebUrl } = require('../src/utils/webUrl');
const { simulateCheckout } = require('../src/controllers/payment.controller');
const { updateCampaign, updateCampaignStatus } = require('../src/controllers/campaign.controller');

function createResponse() {
  return {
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

function withEnv(values, run) {
  const before = { ...process.env };
  Object.assign(process.env, values);
  try {
    run();
  } finally {
    process.env = before;
  }
}

test('a live site refuses the public example key, a short key and a missing key', () => {
  for (const NODE_ENV of ['production', 'development']) {
    for (const JWT_SECRET of ['vynora_dev_super_secret_jwt_key_replace_in_production_2026', 'short', '']) {
      withEnv({ NODE_ENV, CLIENT_URL: 'https://vynora.example', JWT_SECRET }, () => {
        assert.equal(isLiveSite(), true);
        assert.throws(() => getSecret('JWT_SECRET'), /private random key/);
      });
    }
  }
  withEnv({ NODE_ENV: 'production', JWT_SECRET: 'f'.repeat(96) }, () => {
    assert.equal(getSecret('JWT_SECRET'), 'f'.repeat(96));
  });
});

test('proof links from every platform are accepted', () => {
  for (const link of [
    'https://www.tiktok.com/@shop/video/7301',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s',
    'https://youtu.be/dQw4w9WgXcQ?si=a_b-c',
    'https://www.instagram.com/reel/abc/?igsh=x%3D%3D',
  ]) {
    assert.equal(cleanWebUrl(` ${link} `), link);
  }
  assert.equal(cleanWebUrl('instagram.com/reel/abc'), 'https://instagram.com/reel/abc');
});

test('text that is not a web link is refused quickly', () => {
  const started = Date.now();
  for (const text of ['', 'done', 'my post link', 'javascript:alert(1)', 'https://a:b@site.pk/x', `a.pk/${'a'.repeat(300)}!`]) {
    assert.equal(cleanWebUrl(text), null, text);
  }
  cleanWebUrl(`a.pk/${'a'.repeat(200)}!`);
  assert.ok(Date.now() - started < 200);
});

// These tests are about the demo checkout, whatever server/.env says
for (const name of ['JAZZCASH_NUMBER', 'EASYPAISA_NUMBER', 'BANK_ACCOUNT']) process.env[`PAYMENT_${name}`] = '';

async function payDeposit({ contracts, deposits }) {
  const calls = [];
  const connection = {
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes('FROM collaborations')) return [contracts];
      if (sql.includes('FROM payments')) return [deposits];
      return [{ insertId: 1, affectedRows: 1 }];
    },
  };
  pool = { getConnection: async () => connection };
  const res = createResponse();
  await simulateCheckout({ user: { id: 7 }, body: { type: 'escrow_hold', collaboration_id: 3 } }, res, assert.fail);
  return { res, calls, inserted: calls.some(({ sql }) => sql.includes('INSERT INTO payments')) };
}

test('a deposit is only recorded once, by the business that owns the contract', async () => {
  const contract = { id: 3, agreed_rate: 5000, status: 'in_progress', campaign_title: 'Launch' };

  const stranger = await payDeposit({ contracts: [], deposits: [] });
  assert.equal(stranger.res.statusCode, 404);
  assert.equal(stranger.inserted, false);
  assert.deepEqual(stranger.calls[0].params, [3, 7]);

  const again = await payDeposit({ contracts: [contract], deposits: [{ id: 1 }] });
  assert.equal(again.res.statusCode, 409);
  assert.equal(again.inserted, false);

  const owner = await payDeposit({ contracts: [contract], deposits: [] });
  assert.equal(owner.inserted, true);
});

test('a business cannot publish or edit a campaign that was cancelled', async () => {
  pool = {
    query: async (sql) => {
      if (sql.includes('business_profiles')) return [[{ id: 4 }]];
      if (sql.startsWith('UPDATE')) return [{ affectedRows: 0 }];
      return [[{ id: 9, status: 'cancelled' }]];
    },
  };
  for (const action of [updateCampaignStatus, updateCampaign]) {
    const res = createResponse();
    await action({ params: { id: 9 }, body: { status: 'published' }, user: { id: 7 } }, res);
    assert.equal(res.statusCode, 409);
  }
});
