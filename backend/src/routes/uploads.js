const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Upload single image
router.post(
  '/image',
  authenticate,
  upload.single('image'),
  (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError('No file uploaded', 400);
      }

      const imageUrl = `/uploads/${req.file.filename}`;

      res.json({
        message: 'Image uploaded successfully',
        url: imageUrl,
        filename: req.file.filename,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Delete image
router.delete('/image/:filename', authenticate, async (req, res, next) => {
  try {
    const { filename } = req.params;
    const filepath = path.join(__dirname, '../../uploads', filename);

    // Security check - prevent directory traversal
    if (filename.includes('..') || filename.includes('/')) {
      throw new AppError('Invalid filename', 400);
    }

    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
      res.json({ message: 'Image deleted successfully' });
    } else {
      throw new AppError('Image not found', 404);
    }
  } catch (error) {
    next(error);
  }
});

// Error handler for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size too large. Maximum size is 5MB.' });
    }
    return res.status(400).json({ error: error.message });
  }
  next(error);
});

module.exports = router;
