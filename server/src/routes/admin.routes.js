const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const adminController = require('../controllers/admin.controller');

// All admin routes strictly require role: 'admin'
router.use(requireAuth, requireRole('admin'));

// 1. Aggregated platform metrics
router.get('/stats', adminController.getPlatformStats);

// 2. User governance & moderation
router.get('/users', adminController.getUsers);
router.patch('/users/:id/toggle-status', adminController.toggleUserStatus);

// 3. Campaign moderation & takedowns
router.get('/campaigns', adminController.getCampaignsForModeration);
router.patch('/campaigns/:id/status', adminController.updateCampaignStatus);

// 4. Platform audit logs & compliance trail
router.get('/audit-logs', adminController.getAuditLogs);

module.exports = router;
