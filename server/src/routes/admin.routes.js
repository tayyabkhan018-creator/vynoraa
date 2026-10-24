const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const adminController = require('../controllers/admin.controller');

// All admin routes strictly require role: 'admin'
router.use(requireAuth, requireRole('admin'));

// Aggregated platform metrics
router.get('/stats', adminController.getPlatformStats);

// User moderation directory
router.get('/users', adminController.getUsers);

// Toggle user suspension
router.patch('/users/:id/toggle-status', adminController.toggleUserStatus);

module.exports = router;
