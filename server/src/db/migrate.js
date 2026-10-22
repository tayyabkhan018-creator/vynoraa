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
