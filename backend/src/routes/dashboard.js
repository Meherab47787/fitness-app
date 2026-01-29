const express = require('express');
const { authenticate } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.use(authenticate);

// Get dashboard stats
router.get('/stats', dashboardController.getStats);

// Get admin stats (admin only)
router.get('/admin-stats', dashboardController.getAdminStats);

module.exports = router;
