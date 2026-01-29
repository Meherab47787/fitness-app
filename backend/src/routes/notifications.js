const express = require('express');
const { param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const notificationController = require('../controllers/notificationController');

const router = express.Router();

router.use(authenticate);

// Get all notifications
router.get(
  '/',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('unreadOnly').optional().isBoolean(),
  ]),
  notificationController.getNotifications
);

// Get unread count
router.get('/unread-count', notificationController.getUnreadCount);

// Mark all as read
router.put('/read-all', notificationController.markAllAsRead);

// Mark single notification as read
router.put(
  '/:id/read',
  validate([param('id').isUUID()]),
  notificationController.markAsRead
);

// Delete notification
router.delete(
  '/:id',
  validate([param('id').isUUID()]),
  notificationController.deleteNotification
);

module.exports = router;
