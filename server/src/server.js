const dotenv = require('dotenv');
const app = require('./app');
const { initDbConnection } = require('./config/db');

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  // Initialize and verify database connection
  await initDbConnection();

  app.listen(PORT, () => {
    console.log(`[VYNORA Server] REST API running at http://localhost:${PORT}`);
    console.log(`[VYNORA Server] Health check available at http://localhost:${PORT}/api/v1/health`);
  });
}

startServer().catch((err) => {
  console.error('[VYNORA Server] Fatal startup error:', err);
  process.exit(1);
});
