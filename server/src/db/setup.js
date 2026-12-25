const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');
const runMigrations = require('./migrate');
const { ensureBusinessPlan } = require('./businessPlan');
const { passwordProblem } = require('../utils/password');

// Prepares a new live database: tables, the business plan and the first admin.
// It adds no sample data and is safe to run again.
async function setUpDatabase() {
  await runMigrations();
  const pool = getPool();

  await ensureBusinessPlan(pool);
  console.log('[Setup] Business plan is ready.');

  const [admins] = await pool.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (admins.length > 0) {
    console.log('[Setup] An admin account already exists, so none was created.');
    return;
  }

  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env to create the first admin, then run this again.');
  }
  const problem = passwordProblem(password, 'admin');
  if (problem) throw new Error(`ADMIN_PASSWORD: ${problem}`);

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) throw new Error('ADMIN_EMAIL already belongs to a brand or creator. Use another address.');

  await pool.query("INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, 'admin', 'active')", [
    email,
    await bcrypt.hash(password, 10),
  ]);
  console.log(`[Setup] Admin account ${email} created. Remove ADMIN_PASSWORD from server/.env now.`);
}

if (require.main === module) {
  setUpDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('[Setup] Failed:', error.message);
      process.exit(1);
    });
}

module.exports = setUpDatabase;
