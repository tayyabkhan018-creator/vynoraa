const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getPool, initDbConnection, dbConfig } = require('../config/db');

async function runMigrations() {
  console.log('[Migration] Starting database migration...');
  const isConnected = await initDbConnection();
  if (!isConnected) {
    console.error('[Migration] Aborting: Unable to connect to MySQL database.');
    process.exit(1);
  }

  const pool = getPool();
  const schemaPath = path.join(__dirname, '../../migrations/001_initial_schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    ...dbConfig,
    multipleStatements: true,
  });

  try {
    console.log('[Migration] Executing schema SQL script...');
    await connection.query(schemaSql);

    // Ensure incremental columns exist on existing databases
    const optionalPaymentColumns = [
      { name: 'account_number', definition: 'VARCHAR(50) NULL AFTER payment_method' },
      { name: 'proof_screenshot_url', definition: 'VARCHAR(500) NULL AFTER account_number' },
    ];
    for (const col of optionalPaymentColumns) {
      const [existing] = await connection.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'payments' AND COLUMN_NAME = ?`,
        [col.name]
      );
      if (existing.length === 0) {
        await connection.query(`ALTER TABLE payments ADD COLUMN ${col.name} ${col.definition}`);
        console.log(`[Migration] Added column payments.${col.name}.`);
      }
    }

    const [googleColumn] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'google_sub'`
    );
    if (googleColumn.length === 0) {
      await connection.query(
        'ALTER TABLE users ADD COLUMN google_sub VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE AFTER password_hash'
      );
      console.log('[Migration] Added column users.google_sub.');
    }

    console.log('[Migration] All tables and constraints created successfully.');
  } catch (error) {
    console.error('[Migration] Failed executing migration:', error.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  runMigrations().then(() => {
    console.log('[Migration] Migration completed successfully.');
    process.exit(0);
  });
}

module.exports = runMigrations;
