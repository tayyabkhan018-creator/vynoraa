const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');

// Public authentication routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);

// Protected authentication routes
router.get('/me', requireAuth, authController.getMe);
router.put('/password', requireAuth, authController.updatePassword);

module.exports = router;
