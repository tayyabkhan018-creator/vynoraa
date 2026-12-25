const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const { getPool } = require('./config/db');
const { getSecret } = require('./config/environment');

const app = express();

// Number of proxies in front of the server, so sign in limits see each visitor's own address
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(getSecret('COOKIE_SECRET')));

// Static uploads serving
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint
app.get('/api/v1/health', async (req, res) => {
  let dbStatus = 'disconnected';
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT 1 as is_alive');
    if (rows && rows[0]?.is_alive === 1) {
      dbStatus = 'connected';
    }
  } catch (err) {
    dbStatus = `error: ${err.message}`;
  }

  res.status(200).json({
    status: 'ok',
    service: 'VYNORA API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    database: dbStatus,
  });
});

// API Routes
app.use('/api/v1/auth', require('./routes/auth.routes'));
app.use('/api/v1/uploads', require('./routes/upload.routes'));
app.use('/api/v1/profiles', require('./routes/profile.routes'));
app.use('/api/v1/campaigns', require('./routes/campaign.routes'));
app.use('/api/v1/applications', require('./routes/application.routes'));
app.use('/api/v1/collaborations', require('./routes/collaboration.routes'));
app.use('/api/v1/messages', require('./routes/message.routes'));
app.use('/api/v1/admin', require('./routes/admin.routes'));
app.use('/api/v1', require('./routes/payment.routes'));

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Cannot ${req.method} ${req.originalUrl}`,
  });
});

// Centralized Error Handler
app.use((err, req, res, next) => {
  console.error('[Error]', err);
  const status = err.status || 500;
  res.status(status).json({
    status: 'error',
    message: err.message || 'Internal Server Error',
  });
});

module.exports = app;
