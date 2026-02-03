const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('../config');

let io = null;
const connectedUsers = new Map();

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: config.cors.origin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;
    console.log(`User connected: ${userId}`);

    // Add user to connected users
    connectedUsers.set(userId, socket.id);

    // Join user's personal room
    socket.join(`user:${userId}`);

    // Handle joining conversation rooms
    socket.on('join:conversation', (otherUserId) => {
      const roomId = [userId, otherUserId].sort().join(':');
      socket.join(`conversation:${roomId}`);
    });

    // Handle leaving conversation rooms
    socket.on('leave:conversation', (otherUserId) => {
      const roomId = [userId, otherUserId].sort().join(':');
      socket.leave(`conversation:${roomId}`);
    });

    // Handle typing indicator
    socket.on('typing:start', (otherUserId) => {
      const roomId = [userId, otherUserId].sort().join(':');
      socket.to(`conversation:${roomId}`).emit('typing:start', { userId });
    });

    socket.on('typing:stop', (otherUserId) => {
      const roomId = [userId, otherUserId].sort().join(':');
      socket.to(`conversation:${roomId}`).emit('typing:stop', { userId });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${userId}`);
      connectedUsers.delete(userId);
    });
  });

  return io;
};

// Utility functions for emitting events
const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
  }
};

const emitNewMessage = (_senderId, receiverId, message) => {
  if (io) {
    // Only emit to the receiver - sender already has the message from API response
    // This prevents duplicate messages on the sender's side
    io.to(`user:${receiverId}`).emit('message:new', message);
    // Also send notification
    io.to(`user:${receiverId}`).emit('message:notification', message);
  }
};

const emitNotification = (userId, notification) => {
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', notification);
  }
};

const isUserOnline = (userId) => {
  return connectedUsers.has(userId);
};

const getOnlineUsers = () => {
  return Array.from(connectedUsers.keys());
};

module.exports = {
  initializeSocket,
  emitToUser,
  emitNewMessage,
  emitNotification,
  isUserOnline,
  getOnlineUsers,
};
