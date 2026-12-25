const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const adminController = require('../controllers/admin.controller');
const manualPaymentController = require('../controllers/manualPayment.controller');

// All admin routes strictly require role: 'admin'
router.use(requireAuth, requireRole('admin'));

// 1. Aggregated platform metrics
router.get('/stats', adminController.getPlatformStats);
router.get('/details/:section', adminController.getOverviewDetails);

// Chat messages blocked for sharing contact details
router.get('/chat-warnings/unreviewed', adminController.getUnreviewedWarnings);
router.patch('/chat-warnings/:id/review', adminController.reviewWarning);

// 2. User governance & moderation
router.get('/admins', adminController.getAdmins);
router.post('/admins', adminController.createAdmin);
router.get('/users', adminController.getUsers);
router.patch('/users/:id/toggle-status', adminController.toggleUserStatus);
router.delete('/users', adminController.deleteUsers);

// 3. Campaign moderation & takedowns
router.get('/campaigns', adminController.getCampaignsForModeration);
router.patch('/campaigns/:id/status', adminController.updateCampaignStatus);

// 4. Platform audit logs & compliance trail
router.get('/audit-logs', adminController.getAuditLogs);

// 5. Complete payments ledger & business subscription records
router.get('/payments', adminController.getPaymentsAndSubscriptions);
router.delete('/payments', adminController.deletePayments);
router.get('/payments/pending', manualPaymentController.getPending);
router.patch('/payments/:id/review', manualPaymentController.reviewPayment);
router.get('/payouts', manualPaymentController.getPayouts);
router.patch('/payouts/:id/paid', manualPaymentController.markPayoutPaid);
router.post('/collaborations/:id/refund', manualPaymentController.refundDeposit);

module.exports = router;
