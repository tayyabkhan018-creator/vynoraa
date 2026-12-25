const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { messageLimit } = require('../middleware/rateLimit');
const messageController = require('../controllers/message.controller');

// Get all message threads/conversations for logged-in user
router.get('/conversations', requireAuth, messageController.getConversations);

// Get total unread count for notifications/badge
router.get('/unread-count', requireAuth, messageController.getUnreadCount);

// Get messages in a specific collaboration thread
router.get('/collaboration/:collaborationId', requireAuth, messageController.getCollaborationMessages);

// Send a message in a specific collaboration thread
router.post('/collaboration/:collaborationId', requireAuth, messageLimit, messageController.sendMessage);

// Support thread between a brand or creator and the admins
router.get('/support/:userId', requireAuth, messageController.getSupportMessages);
router.post('/support/:userId', requireAuth, messageLimit, messageController.sendSupportMessage);

module.exports = router;
