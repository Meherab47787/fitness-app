import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

let socket = null;
let currentToken = null;
let isConnecting = false;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;
const connectionCallbacks = [];

export const initSocket = (token) => {
  // Prevent duplicate initialization with same token
  if (socket && socket.connected && currentToken === token) {
    return socket;
  }

  // Prevent concurrent connection attempts
  if (isConnecting) {
    return socket;
  }

  // Disconnect existing socket if token changed
  if (socket && currentToken !== token) {
    socket.disconnect();
    socket = null;
  }

  if (socket) {
    return socket;
  }

  isConnecting = true;
  currentToken = token;
  reconnectAttempts = 0;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
  });

  socket.on('connect', () => {
    console.log('Socket connected');
    isConnecting = false;
    reconnectAttempts = 0;
    // Execute any pending connection callbacks
    connectionCallbacks.forEach(cb => cb());
    connectionCallbacks.length = 0; // Clear callbacks
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
    // Don't reset socket on temporary disconnects
    if (reason === 'io server disconnect') {
      // Server forced disconnect, need to reconnect manually
      socket.connect();
    }
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error.message);
    isConnecting = false;
    reconnectAttempts++;

    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error('Max reconnection attempts reached');
    }
  });

  socket.on('reconnect', (attemptNumber) => {
    console.log('Socket reconnected after', attemptNumber, 'attempts');
  });

  socket.on('reconnect_error', (error) => {
    console.error('Socket reconnection error:', error.message);
  });

  return socket;
};

export const getSocket = () => socket;

export const isSocketConnected = () => socket?.connected || false;

// Execute callback when socket connects (or immediately if already connected)
export const onSocketConnect = (callback) => {
  if (socket?.connected) {
    callback();
  } else {
    connectionCallbacks.push(callback);
  }
};

export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    currentToken = null;
    isConnecting = false;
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
