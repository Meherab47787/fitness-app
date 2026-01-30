import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  PaperAirplaneIcon,
  MagnifyingGlassIcon,
  UserCircleIcon,
  Bars3Icon,
  XMarkIcon,
  ArrowLeftIcon,
} from '@heroicons/react/24/outline';
import { chatApi, clientsApi } from '../../services/api';
import {
  joinConversation,
  leaveConversation,
  onNewMessage,
  onTypingStart,
  onTypingStop,
  startTyping,
  stopTyping,
  removeListener,
  isSocketConnected,
} from '../../services/socket';
import useAuthStore from '../../context/authStore';
import { useError } from '../../context/errorHandler';

const Chat = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { handleError } = useError();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [showSidebar, setShowSidebar] = useState(true);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const socketListenersRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const response = await chatApi.getConversations();

      setConversations(
        Array.isArray(response.data?.conversations)
          ? response.data.conversations
          : []
      );
    } catch (error) {
      handleError(error, 'Failed to load conversations');
      setConversations([]); // safety fallback
    } finally {
      setIsLoadingConversations(false);
    }
  };

  const fetchMessages = useCallback(async (targetUserId) => {
    setIsLoadingMessages(true);
    try {
      const response = await chatApi.getMessages(targetUserId, { limit: 50 });
      setMessages(response.data.messages.reverse());
      await chatApi.markAsRead(targetUserId);
    } catch (error) {
      handleError(error, 'Failed to load messages');
    } finally {
      setIsLoadingMessages(false);
    }
  }, [handleError]);

  const fetchAvailableUsers = async () => {
    try {
      if (user?.role === 'TRAINER' || user?.role === 'ADMIN') {
        const response = await clientsApi.getAll({ limit: 100 });
        setAvailableUsers(response.data.clients);
      }
    } catch (error) {
      handleError(error, 'Failed to load users');
    }
  };

  useEffect(() => {
    fetchConversations();
    fetchAvailableUsers();
  }, []);

  // Effect to update selected user when conversations load
  useEffect(() => {
    if (userId && conversations.length > 0) {
      const conv = conversations.find((c) => c.user.id === userId);
      if (conv) {
        setSelectedUser(conv.user);
      }
    }
  }, [userId, conversations]);

  // Separate effect for socket and message handling - only depends on userId
  useEffect(() => {
    if (!userId) return;

    // Prevent duplicate listener setup
    if (socketListenersRef.current === userId) return;
    socketListenersRef.current = userId;

    fetchMessages(userId);

    // Only setup socket if connected
    if (!isSocketConnected()) {
      console.warn('Socket not connected, skipping socket setup');
      return;
    }

    joinConversation(userId);

    const handleNewMessage = (message) => {
      if (message.senderId === userId || message.receiverId === userId) {
        setMessages((prev) => [...prev, message]);
        chatApi.markAsRead(userId);
      }
    };

    const handleTypingStart = (data) => {
      const typingUserId = data?.userId || data;
      if (typingUserId === userId) {
        setIsTyping(true);
      }
    };

    const handleTypingStop = (data) => {
      const typingUserId = data?.userId || data;
      if (typingUserId === userId) {
        setIsTyping(false);
      }
    };

    onNewMessage(handleNewMessage);
    onTypingStart(handleTypingStart);
    onTypingStop(handleTypingStop);

    return () => {
      socketListenersRef.current = null;
      leaveConversation(userId);
      removeListener('message:new');
      removeListener('typing:start');
      removeListener('typing:stop');
    };
  }, [userId, fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !userId) return;

    try {
      console.log("CHAT HELP");
      
      console.log(userId);
      console.log(newMessage);
      
      
      const response = await chatApi.sendMessage(userId, newMessage.trim());
      console.log("CHAT RESPONSE");
      console.log(response);
      
      setMessages((prev) => [...prev, response.data.message]);
      setNewMessage('');
      stopTyping(userId);
      fetchConversations();
    } catch (error) {
      handleError(error, 'Failed to send message');
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    if (userId) {
      startTyping(userId);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        stopTyping(userId);
      }, 1000);
    }
  };

  const handleSelectConversation = (conv) => {
    setSelectedUser(conv.user);
    navigate(`/chat/${conv.user.id}`);
    setShowSidebar(false); // Hide sidebar on mobile after selection
  };

  const handleStartNewChat = (targetUser) => {
    setSelectedUser(targetUser);
    navigate(`/chat/${targetUser.id}`);
    setShowSidebar(false); // Hide sidebar on mobile after selection
  };

  const handleBackToConversations = () => {
    setShowSidebar(true);
    navigate('/chat');
  };

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.user.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.user.lastName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAvailableUsers = availableUsers.filter(
    (u) =>
      !conversations.some((c) => c.user.id === u.id) &&
      (u.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.lastName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="page-container h-[calc(100vh-4rem)]">
      <div className="card h-full flex overflow-hidden">
        {/* Conversations Sidebar */}
        <div className={`${
          showSidebar || !userId ? 'flex' : 'hidden'
        } md:flex w-full md:w-80 border-r border-secondary-700 flex-col`}>
          <div className="p-3 md:p-4 border-b border-secondary-700">
            <h2 className="text-lg font-semibold text-white mb-3 md:mb-4">Messages</h2>
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-secondary-400" />
              <input
                type="text"
                className="input pl-10 text-sm md:text-base"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoadingConversations ? (
              <div className="p-3 md:p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse flex items-center gap-3">
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-secondary-700 rounded-full"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-secondary-700 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-secondary-700 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {filteredConversations.length === 0 && filteredAvailableUsers.length === 0 ? (
                  <div className="p-4 text-center text-secondary-400 text-sm">
                    No conversations yet
                  </div>
                ) : (
                  <div className="divide-y divide-secondary-700">
                    {filteredConversations.map((conv) => (
                      <button
                        key={conv.user.id}
                        onClick={() => handleSelectConversation(conv)}
                        className={`w-full p-3 md:p-4 flex items-center gap-3 hover:bg-secondary-700/50 active:bg-secondary-700/70 transition-colors text-left ${
                          userId === conv.user.id ? 'bg-secondary-700/50' : ''
                        }`}
                      >
                        <div className="relative flex-shrink-0">
                          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium text-sm md:text-base">
                            {conv.user.firstName[0]}
                            {conv.user.lastName[0]}
                          </div>
                          {conv.unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium text-white truncate text-sm md:text-base">
                              {conv.user.firstName} {conv.user.lastName}
                            </p>
                            {conv.lastMessage && (
                              <span className="text-xs text-secondary-400 flex-shrink-0">
                                {format(new Date(conv.lastMessage.createdAt), 'MMM d')}
                              </span>
                            )}
                          </div>
                          {conv.lastMessage && (
                            <p className="text-xs md:text-sm text-secondary-400 truncate">
                              {conv.lastMessage.content}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}

                    {filteredAvailableUsers.length > 0 && (
                      <>
                        <div className="px-3 md:px-4 py-2 bg-secondary-800/50">
                          <p className="text-xs text-secondary-400 uppercase font-medium">
                            Start a new conversation
                          </p>
                        </div>
                        {filteredAvailableUsers.map((u) => (
                          <button
                            key={u.id}
                            onClick={() => handleStartNewChat(u)}
                            className="w-full p-3 md:p-4 flex items-center gap-3 hover:bg-secondary-700/50 active:bg-secondary-700/70 transition-colors text-left"
                          >
                            <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-secondary-600 flex items-center justify-center text-white font-medium text-sm md:text-base flex-shrink-0">
                              {u.firstName[0]}
                              {u.lastName[0]}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-white text-sm md:text-base truncate">
                                {u.firstName} {u.lastName}
                              </p>
                              <p className="text-xs md:text-sm text-secondary-400 truncate">{u.email}</p>
                            </div>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className={`${
          !showSidebar || !userId ? 'flex' : 'hidden'
        } md:flex flex-1 flex-col w-full`}>
          {!userId ? (
            <div className="flex-1 flex items-center justify-center text-secondary-400 p-4">
              <div className="text-center">
                <UserCircleIcon className="h-12 w-12 md:h-16 md:w-16 mx-auto mb-4" />
                <p className="text-base md:text-lg">Select a conversation to start messaging</p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="p-3 md:p-4 border-b border-secondary-700 flex items-center gap-2 md:gap-3">
                {/* Back button for mobile */}
                <button
                  onClick={handleBackToConversations}
                  className="md:hidden p-2 -ml-2 hover:bg-secondary-700/50 rounded-lg transition-colors"
                  aria-label="Back to conversations"
                >
                  <ArrowLeftIcon className="h-5 w-5 text-white" />
                </button>

                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium text-sm md:text-base flex-shrink-0">
                  {selectedUser?.firstName?.[0]}
                  {selectedUser?.lastName?.[0]}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-white text-sm md:text-base truncate">
                    {selectedUser?.firstName} {selectedUser?.lastName}
                  </p>
                  {isTyping && (
                    <p className="text-xs md:text-sm text-primary-400">typing...</p>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 md:space-y-4">
                {isLoadingMessages ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-secondary-400 text-sm md:text-base px-4">
                    <p>No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isOwn = message.senderId === user?.id;
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-3 md:px-4 py-2 ${
                            isOwn
                              ? 'bg-primary-600 text-white rounded-br-md'
                              : 'bg-secondary-700 text-white rounded-bl-md'
                          }`}
                        >
                          <p className="break-words text-sm md:text-base">{message.content}</p>
                          <p
                            className={`text-xs mt-1 ${
                              isOwn ? 'text-primary-200' : 'text-secondary-400'
                            }`}
                          >
                            {format(new Date(message.createdAt), 'h:mm a')}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="p-3 md:p-4 border-t border-secondary-700">
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="input flex-1 text-sm md:text-base"
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={handleTyping}
                  />
                  <button
                    type="submit"
                    className="btn-primary px-3 md:px-4 flex-shrink-0"
                    disabled={!newMessage.trim()}
                  >
                    <PaperAirplaneIcon className="h-5 w-5" />
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
