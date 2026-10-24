const express = require('express');
const router = express.Router();
const campaignController = require('../controllers/campaign.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

// Public / Influencer browsing routes
router.get('/', campaignController.listCampaigns);

// Business specific campaign routes (MUST precede /:id)
router.get('/business/my-campaigns', requireAuth, requireRole('business'), campaignController.getMyCampaigns);
router.get('/business/stats', requireAuth, requireRole('business'), campaignController.getBusinessDashboardStats);

// Single campaign detail route
router.get('/:id', campaignController.getCampaignById);

// Business campaign creation & mutations
router.post('/', requireAuth, requireRole('business'), campaignController.createCampaign);
router.put('/:id', requireAuth, requireRole('business'), campaignController.updateCampaign);
router.patch('/:id/status', requireAuth, requireRole('business'), campaignController.updateCampaignStatus);

module.exports = router;
