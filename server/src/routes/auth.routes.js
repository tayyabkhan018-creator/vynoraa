const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const passwordResetController = require('../controllers/passwordReset.controller');
const { requireAuth } = require('../middleware/auth');
const {
  signInLimits,
  googleLimit,
  registerLimit,
  passwordResetLimit,
  passwordChangeLimit,
} = require('../middleware/rateLimit');

// Public authentication routes
router.post('/register', registerLimit, authController.register);
router.post('/login', signInLimits, authController.login);
router.get('/google', authController.getGoogleConfig);
router.post('/google', googleLimit, authController.googleSignIn);
router.post('/logout', authController.logout);
router.post('/forgot-password', passwordResetLimit, passwordResetController.forgotPassword);
router.post('/reset-password', passwordResetLimit, passwordResetController.resetPassword);

// Protected authentication routes
router.get('/me', requireAuth, authController.getMe);
router.put('/password', requireAuth, passwordChangeLimit, authController.updatePassword);

module.exports = router;
