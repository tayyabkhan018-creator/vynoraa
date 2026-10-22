const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profile.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

// Business Profile Routes
router.get('/business/me', requireAuth, requireRole('business'), profileController.getBusinessProfile);
router.put('/business/me', requireAuth, requireRole('business'), profileController.updateBusinessProfile);

// Influencer Profile Routes
router.get('/influencer/me', requireAuth, requireRole('influencer'), profileController.getInfluencerProfile);
router.put('/influencer/me', requireAuth, requireRole('influencer'), profileController.updateInfluencerProfile);
router.post('/influencer/socials', requireAuth, requireRole('influencer'), profileController.addOrUpdateSocialAccount);
router.delete('/influencer/socials/:id', requireAuth, requireRole('influencer'), profileController.deleteSocialAccount);

// Public / Business Influencer Discovery Routes
router.get('/influencers', profileController.listInfluencers);
router.get('/influencers/:id', profileController.getInfluencerById);

module.exports = router;
