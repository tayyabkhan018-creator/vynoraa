const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { requireAuth } = require('../middleware/auth');
const { uploadLimit } = require('../middleware/rateLimit');

// Single image upload endpoint
router.post('/image', requireAuth, uploadLimit, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        status: 'error',
        message: err.message || 'Image upload failed.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        status: 'error',
        message: 'No image file uploaded. Key must be "image".',
      });
    }

    // Relative web-accessible path
    const relativeUrl = `/uploads/${req.file.filename}`;
    return res.status(200).json({
      status: 'success',
      message: 'Image uploaded successfully.',
      data: {
        url: relativeUrl,
        filename: req.file.filename,
        size: req.file.size,
      },
    });
  });
});

module.exports = router;
