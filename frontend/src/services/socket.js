import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

let socket = null;

export const initSocket = (token) => {
  if (socket) {
    socket.disconnect();
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('Socket connected');
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const joinConversation = (userId) => {
  if (socket) {
    socket.emit('join:conversation', userId);
  }
};

export const leaveConversation = (userId) => {
  if (socket) {
    socket.emit('leave:conversation', userId);
  }
};

export const startTyping = (userId) => {
  if (socket) {
    socket.emit('typing:start', userId);
  }
};

export const stopTyping = (userId) => {
  if (socket) {
    socket.emit('typing:stop', userId);
  }
};

export const onNewMessage = (callback) => {
  if (socket) {
    socket.on('message:new', callback);
  }
};

export const onMessageNotification = (callback) => {
  if (socket) {
    socket.on('message:notification', callback);
  }
};

export const onTypingStart = (callback) => {
  if (socket) {
    socket.on('typing:start', callback);
  }
};

export const onTypingStop = (callback) => {
  if (socket) {
    socket.on('typing:stop', callback);
  }
};

export const onNotification = (callback) => {
  if (socket) {
    socket.on('notification:new', callback);
  }
};

export const removeListener = (event) => {
  if (socket) {
    socket.off(event);
  }
};
