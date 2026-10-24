const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const collaborationController = require('../controllers/collaboration.controller');

// List collaborations for logged-in user
router.get('/', requireAuth, collaborationController.getCollaborations);

// Detailed view of a single collaboration
router.get('/:id', requireAuth, collaborationController.getCollaborationById);

// Submit deliverable proof (Influencer only)
router.post(
  '/:id/deliverables',
  requireAuth,
  requireRole('influencer'),
  collaborationController.submitDeliverable
);

// Review deliverable proof (Business only - approve or request revision)
router.patch(
  '/:id/review',
  requireAuth,
  requireRole('business'),
  collaborationController.reviewDeliverable
);

module.exports = router;
