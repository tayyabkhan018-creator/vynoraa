const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const applicationController = require('../controllers/application.controller');

// Influencer routes
router.post(
  '/',
  requireAuth,
  requireRole('influencer'),
  applicationController.applyToCampaign
);

router.get(
  '/my-applications',
  requireAuth,
  requireRole('influencer'),
  applicationController.getMyApplications
);

router.get(
  '/influencer/stats',
  requireAuth,
  requireRole('influencer'),
  applicationController.getInfluencerDashboardStats
);

router.get(
  '/campaign/:campaignId/check',
  requireAuth,
  requireRole('influencer'),
  applicationController.checkApplicationStatus
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('influencer'),
  applicationController.withdrawApplication
);

// Business routes
router.get(
  '/campaign/:campaignId',
  requireAuth,
  requireRole('business'),
  applicationController.getCampaignApplications
);

router.patch(
  '/:id/accept',
  requireAuth,
  requireRole('business'),
  applicationController.acceptApplication
);

router.patch(
  '/:id/reject',
  requireAuth,
  requireRole('business'),
  applicationController.rejectApplication
);

module.exports = router;
