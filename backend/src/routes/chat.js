const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const chatController = require('../controllers/chatController');

const router = express.Router();

router.use(authenticate);

// Get all conversations
router.get('/conversations', chatController.getConversations);

// Get available users to chat with
router.get('/available-users', chatController.getAvailableChatUsers);

// Get unread message count
router.get('/unread-count', chatController.getUnreadCount);

// Get messages with a specific user
router.get(
  '/messages/:userId',
  validate([
    param('userId').isUUID(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ]),
  chatController.getMessages
);

// Send message
router.post(
  '/messages',
  validate([
    body('receiverId').isUUID().withMessage('Receiver ID required'),
    body('content').trim().notEmpty().withMessage('Message content required'),
  ]),
  chatController.sendMessage
);

// Mark messages as read
router.put(
  '/messages/:userId/read',
  validate([param('userId').isUUID()]),
  chatController.markAsRead
);

module.exports = router;
