const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const { emitNewMessage, emitNotification } = require('../services/socketService');

// Get conversations list
const getConversations = async (req, res, next) => {
  try {
    // Get all users the current user has exchanged messages with
    const sentMessages = await prisma.message.findMany({
      where: { senderId: req.user.id },
      select: { receiverId: true },
      distinct: ['receiverId'],
    });

    const receivedMessages = await prisma.message.findMany({
      where: { receiverId: req.user.id },
      select: { senderId: true },
      distinct: ['senderId'],
    });

    const userIds = [
      ...new Set([
        ...sentMessages.map((m) => m.receiverId),
        ...receivedMessages.map((m) => m.senderId),
      ]),
    ];

    const conversations = await Promise.all(
      userIds.map(async (userId) => {
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            role: true,
          },
        });

        const lastMessage = await prisma.message.findFirst({
          where: {
            OR: [
              { senderId: req.user.id, receiverId: userId },
              { senderId: userId, receiverId: req.user.id },
            ],
          },
          orderBy: { createdAt: 'desc' },
        });

        const unreadCount = await prisma.message.count({
          where: {
            senderId: userId,
            receiverId: req.user.id,
            isRead: false,
          },
        });

        return {
          user,
          lastMessage,
          unreadCount,
        };
      })
    );

    // Sort by last message date
    conversations.sort((a, b) => {
      const dateA = a.lastMessage?.createdAt || new Date(0);
      const dateB = b.lastMessage?.createdAt || new Date(0);
      return dateB - dateA;
    });

    // Return in expected format with conversations key
    res.json({ conversations });
  } catch (error) {
    next(error);
  }
};

// Get messages with a specific user
const getMessages = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Verify the other user exists and current user has access
    const otherUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        avatar: true,
        role: true,
        trainerId: true,
      },
    });

    if (!otherUser) {
      throw new AppError('User not found', 404);
    }

    // Check if users can message each other (trainer-client relationship or admin)
    const canMessage =
      req.user.role === 'ADMIN' ||
      otherUser.trainerId === req.user.id ||
      req.user.trainerId === otherUser.id ||
      (req.user.role === 'TRAINER' && otherUser.trainerId === req.user.id) ||
      (req.user.role === 'CLIENT' && req.user.trainerId === otherUser.id);

    if (!canMessage) {
      throw new AppError('You cannot message this user', 403);
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: {
          OR: [
            { senderId: req.user.id, receiverId: userId },
            { senderId: userId, receiverId: req.user.id },
          ],
        },
        include: {
          sender: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.message.count({
        where: {
          OR: [
            { senderId: req.user.id, receiverId: userId },
            { senderId: userId, receiverId: req.user.id },
          ],
        },
      }),
    ]);

    // Mark messages as read
    await prisma.message.updateMany({
      where: {
        senderId: userId,
        receiverId: req.user.id,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    res.json({
      messages: messages.reverse(), // Oldest first
      otherUser,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Send message
const sendMessage = async (req, res, next) => {
  try {
    const { receiverId, content } = req.body;

    // Verify receiver exists
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: {
        id: true,
        trainerId: true,
        role: true,
      },
    });

    if (!receiver) {
      throw new AppError('User not found', 404);
    }

    // Check messaging permission
    const canMessage =
      req.user.role === 'ADMIN' ||
      receiver.trainerId === req.user.id ||
      req.user.trainerId === receiver.id;

    if (!canMessage) {
      throw new AppError('You cannot message this user', 403);
    }

    const message = await prisma.message.create({
      data: {
        content,
        senderId: req.user.id,
        receiverId,
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    // Emit socket event for real-time message delivery
    emitNewMessage(req.user.id, receiverId, message);

    // Create notification for receiver
    const notification = await prisma.notification.create({
      data: {
        userId: receiverId,
        type: 'NEW_MESSAGE',
        title: 'New Message',
        message: `${req.user.firstName} sent you a message`,
        data: { messageId: message.id, senderId: req.user.id },
      },
    });

    // Emit socket notification
    emitNotification(receiverId, notification);

    res.status(201).json(message);
  } catch (error) {
    next(error);
  }
};

// Mark messages as read
const markAsRead = async (req, res, next) => {
  try {
    const { userId } = req.params;

    await prisma.message.updateMany({
      where: {
        senderId: userId,
        receiverId: req.user.id,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    next(error);
  }
};

// Get unread message count
const getUnreadCount = async (req, res, next) => {
  try {
    const count = await prisma.message.count({
      where: {
        receiverId: req.user.id,
        isRead: false,
      },
    });

    res.json({ unreadCount: count });
  } catch (error) {
    next(error);
  }
};

// Get available users to chat with
const getAvailableChatUsers = async (req, res, next) => {
  try {
    let users = [];

    if (req.user.role === 'ADMIN') {
      // Admin can chat with anyone except themselves
      users = await prisma.user.findMany({
        where: {
          id: { not: req.user.id },
          isActive: true,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          avatar: true,
          role: true,
        },
        orderBy: { firstName: 'asc' },
      });
    } else if (req.user.role === 'TRAINER') {
      // Trainer can chat with their clients
      users = await prisma.user.findMany({
        where: {
          trainerId: req.user.id,
          isActive: true,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          avatar: true,
          role: true,
        },
        orderBy: { firstName: 'asc' },
      });
    } else if (req.user.role === 'CLIENT') {
      // Client can chat with their trainer
      if (req.user.trainerId) {
        const trainer = await prisma.user.findUnique({
          where: { id: req.user.trainerId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            avatar: true,
            role: true,
          },
        });
        if (trainer) {
          users = [trainer];
        }
      }
    }

    res.json({ users });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getConversations,
  getMessages,
  sendMessage,
  markAsRead,
  getUnreadCount,
  getAvailableChatUsers,
};
