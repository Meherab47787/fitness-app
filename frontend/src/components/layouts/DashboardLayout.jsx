import { useState, useEffect, useRef, Fragment } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Transition, Popover } from '@headlessui/react';
import {
  HomeIcon,
  UsersIcon,
  ClipboardDocumentListIcon,
  CalendarIcon,
  ChatBubbleLeftRightIcon,
  SparklesIcon,
  Cog6ToothIcon,
  CreditCardIcon,
  Bars3Icon,
  XMarkIcon,
  BellIcon,
  ArrowRightOnRectangleIcon,
  UserCircleIcon,
  CheckIcon,
  CalendarDaysIcon,
  ChatBubbleLeftIcon,
  CreditCardIcon as PaymentIcon,
  InformationCircleIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import { BeakerIcon } from '@heroicons/react/24/solid';
import useAuthStore from '../../context/authStore';
import { notificationsApi } from '../../services/api';
import { onNotification, removeListener, isSocketConnected } from '../../services/socket';
import { useError } from '../../context/errorHandler';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Admin Panel', href: '/admin', icon: ChartBarIcon, roles: ['ADMIN'] },
  { name: 'Clients', href: '/clients', icon: UsersIcon, roles: ['TRAINER', 'ADMIN'] },
  { name: 'Exercises', href: '/exercises', icon: BeakerIcon },
  { name: 'Training Plans', href: '/training-plans', icon: ClipboardDocumentListIcon },
  { name: 'Calendar', href: '/calendar', icon: CalendarIcon },
  { name: 'Chat', href: '/chat', icon: ChatBubbleLeftRightIcon },
  { name: 'AI Trainer', href: '/ai-trainer', icon: SparklesIcon },
];

const bottomNavigation = [
  { name: 'Subscription', href: '/subscription', icon: CreditCardIcon },
  { name: 'Settings', href: '/settings', icon: Cog6ToothIcon },
];

const getNotificationIcon = (type) => {
  switch (type) {
    case 'TRAINING_REMINDER':
      return CalendarDaysIcon;
    case 'NEW_MESSAGE':
      return ChatBubbleLeftIcon;
    case 'PAYMENT':
      return PaymentIcon;
    case 'PLAN_UPDATE':
      return ClipboardDocumentListIcon;
    default:
      return InformationCircleIcon;
  }
};

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const { user, logout } = useAuthStore();
  const { handleError } = useError();
  const navigate = useNavigate();
  const notificationListenerRef = useRef(false);

  const fetchNotifications = async () => {
    setNotificationsLoading(true);
    try {
      const response = await notificationsApi.getAll({ limit: 10 });
      setNotifications(response.data.notifications);
      setUnreadNotifications(response.data.unreadCount);
    } catch (error) {
      handleError(error, 'Failed to load notifications');
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const response = await notificationsApi.getUnreadCount();
        setUnreadNotifications(response.data.unreadCount);
      } catch (error) {
        // Silently fail for initial fetch - not critical
        console.error('Failed to fetch notifications:', error);
      }
    };

    fetchUnreadCount();

    // Prevent duplicate listeners
    if (notificationListenerRef.current) return;

    if (isSocketConnected()) {
      notificationListenerRef.current = true;
      onNotification((notification) => {
        setUnreadNotifications((prev) => prev + 1);
        setNotifications((prev) => [notification, ...prev].slice(0, 10));
      });
    }

    return () => {
      notificationListenerRef.current = false;
      removeListener('notification:new');
    };
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadNotifications((prev) => Math.max(0, prev - 1));
    } catch (error) {
      handleError(error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
    } catch (error) {
      handleError(error);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const filteredNavigation = navigation.filter(
    (item) => !item.roles || item.roles.includes(user?.role)
  );

  return (
    <div className="min-h-screen bg-secondary-900">
      {/* Mobile sidebar overlay */}
      <Transition show={sidebarOpen}>
        <div className="fixed inset-0 z-40 lg:hidden">
          <Transition.Child
            enter="transition-opacity ease-linear duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity ease-linear duration-300"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          </Transition.Child>

          <Transition.Child
            enter="transition ease-in-out duration-300 transform"
            enterFrom="-translate-x-full"
            enterTo="translate-x-0"
            leave="transition ease-in-out duration-300 transform"
            leaveFrom="translate-x-0"
            leaveTo="-translate-x-full"
          >
            <div className="relative flex flex-col w-72 bg-secondary-800 h-full">
              <button
                className="absolute top-4 right-4 text-secondary-400 hover:text-white"
                onClick={() => setSidebarOpen(false)}
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
              <SidebarContent navigation={filteredNavigation} />
            </div>
          </Transition.Child>
        </div>
      </Transition>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col">
        <div className="flex flex-col flex-grow bg-secondary-800 border-r border-secondary-700">
          <SidebarContent navigation={filteredNavigation} />
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-72">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-secondary-800/80 backdrop-blur-sm border-b border-secondary-700">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
            <button
              className="lg:hidden text-secondary-400 hover:text-white"
              onClick={() => setSidebarOpen(true)}
            >
              <Bars3Icon className="h-6 w-6" />
            </button>

            <div className="flex items-center gap-4">
              {/* Notifications Dropdown */}
              <Popover className="relative">
                {({ open, close }) => (
                  <>
                    <Popover.Button
                      className="relative p-2 text-secondary-400 hover:text-white transition-colors focus:outline-none"
                      onClick={() => {
                        if (!open) fetchNotifications();
                      }}
                    >
                      <BellIcon className="h-6 w-6" />
                      {unreadNotifications > 0 && (
                        <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                          {unreadNotifications > 9 ? '9+' : unreadNotifications}
                        </span>
                      )}
                    </Popover.Button>

                    <Transition
                      as={Fragment}
                      enter="transition ease-out duration-200"
                      enterFrom="opacity-0 translate-y-1"
                      enterTo="opacity-100 translate-y-0"
                      leave="transition ease-in duration-150"
                      leaveFrom="opacity-100 translate-y-0"
                      leaveTo="opacity-0 translate-y-1"
                    >
                      <Popover.Panel className="absolute right-0 mt-2 w-80 sm:w-96 origin-top-right rounded-lg bg-secondary-800 border border-secondary-700 shadow-xl focus:outline-none z-50">
                        <div className="p-4 border-b border-secondary-700">
                          <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-white">Notifications</h3>
                            {unreadNotifications > 0 && (
                              <button
                                onClick={handleMarkAllAsRead}
                                className="text-xs text-primary-400 hover:text-primary-300"
                              >
                                Mark all as read
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="max-h-96 overflow-y-auto">
                          {notificationsLoading ? (
                            <div className="p-8 text-center">
                              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                            </div>
                          ) : notifications.length === 0 ? (
                            <div className="p-8 text-center text-secondary-400">
                              <BellIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                              <p>No notifications yet</p>
                            </div>
                          ) : (
                            notifications.map((notification) => {
                              const Icon = getNotificationIcon(notification.type);
                              const isClickable = notification.type === 'NEW_MESSAGE' && notification.data?.senderId;
                              return (
                                <div
                                  key={notification.id}
                                  onClick={() => {
                                    if (isClickable) {
                                      handleMarkAsRead(notification.id);
                                      close();
                                      navigate(`/chat/${notification.data.senderId}`);
                                    }
                                  }}
                                  className={`p-4 border-b border-secondary-700 hover:bg-secondary-700/50 transition-colors ${
                                    !notification.isRead ? 'bg-secondary-700/30' : ''
                                  } ${isClickable ? 'cursor-pointer' : ''}`}
                                >
                                  <div className="flex gap-3">
                                    <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                                      notification.type === 'PAYMENT' ? 'bg-green-600/20' :
                                      notification.type === 'NEW_MESSAGE' ? 'bg-blue-600/20' :
                                      notification.type === 'TRAINING_REMINDER' ? 'bg-orange-600/20' :
                                      'bg-primary-600/20'
                                    }`}>
                                      <Icon className={`h-5 w-5 ${
                                        notification.type === 'PAYMENT' ? 'text-green-400' :
                                        notification.type === 'NEW_MESSAGE' ? 'text-blue-400' :
                                        notification.type === 'TRAINING_REMINDER' ? 'text-orange-400' :
                                        'text-primary-400'
                                      }`} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className={`text-sm font-medium ${notification.isRead ? 'text-secondary-300' : 'text-white'}`}>
                                        {notification.title}
                                      </p>
                                      <p className="text-xs text-secondary-400 mt-1 line-clamp-2">
                                        {notification.message}
                                      </p>
                                      <p className="text-xs text-secondary-500 mt-1">
                                        {new Date(notification.createdAt).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })}
                                      </p>
                                    </div>
                                    {!notification.isRead && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleMarkAsRead(notification.id);
                                        }}
                                        className="flex-shrink-0 p-1 text-secondary-400 hover:text-primary-400"
                                        title="Mark as read"
                                      >
                                        <CheckIcon className="h-4 w-4" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <div className="p-3 border-t border-secondary-700">
                          <button
                            onClick={() => navigate('/settings')}
                            className="w-full text-center text-sm text-primary-400 hover:text-primary-300"
                          >
                            View all notifications
                          </button>
                        </div>
                      </Popover.Panel>
                    </Transition>
                  </>
                )}
              </Popover>

              {/* User menu */}
              <Menu as="div" className="relative">
                <Menu.Button className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary-700 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium">
                    {user?.firstName?.[0]}
                    {user?.lastName?.[0]}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium text-white">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-secondary-400 capitalize">
                      {user?.role?.toLowerCase()}
                    </p>
                  </div>
                </Menu.Button>

                <Transition
                  enter="transition ease-out duration-100"
                  enterFrom="transform opacity-0 scale-95"
                  enterTo="transform opacity-100 scale-100"
                  leave="transition ease-in duration-75"
                  leaveFrom="transform opacity-100 scale-100"
                  leaveTo="transform opacity-0 scale-95"
                >
                  <Menu.Items className="absolute right-0 mt-2 w-48 origin-top-right rounded-lg bg-secondary-800 border border-secondary-700 shadow-lg focus:outline-none">
                    <div className="p-1">
                      <Menu.Item>
                        {({ active }) => (
                          <button
                            onClick={() => navigate('/settings')}
                            className={`${
                              active ? 'bg-secondary-700' : ''
                            } group flex w-full items-center rounded-md px-3 py-2 text-sm text-secondary-200`}
                          >
                            <UserCircleIcon className="mr-3 h-5 w-5 text-secondary-400" />
                            Profile
                          </button>
                        )}
                      </Menu.Item>
                      <Menu.Item>
                        {({ active }) => (
                          <button
                            onClick={handleLogout}
                            className={`${
                              active ? 'bg-secondary-700' : ''
                            } group flex w-full items-center rounded-md px-3 py-2 text-sm text-red-400`}
                          >
                            <ArrowRightOnRectangleIcon className="mr-3 h-5 w-5" />
                            Logout
                          </button>
                        )}
                      </Menu.Item>
                    </div>
                  </Menu.Items>
                </Transition>
              </Menu>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="min-h-[calc(100vh-4rem)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const SidebarContent = ({ navigation }) => (
  <>
    <div className="flex items-center h-16 px-6 border-b border-secondary-700">
      <h1 className="text-xl font-bold text-white">
        FitTrack <span className="text-primary-400">Pro</span>
      </h1>
    </div>

    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {navigation.map((item) => (
        <NavLink
          key={item.name}
          to={item.href}
          className={({ isActive }) =>
            `flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive
                ? 'bg-primary-600 text-white'
                : 'text-secondary-300 hover:bg-secondary-700 hover:text-white'
            }`
          }
        >
          <item.icon className="mr-3 h-5 w-5" />
          {item.name}
        </NavLink>
      ))}
    </nav>

    <div className="px-3 py-4 border-t border-secondary-700 space-y-1">
      {bottomNavigation.map((item) => (
        <NavLink
          key={item.name}
          to={item.href}
          className={({ isActive }) =>
            `flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive
                ? 'bg-primary-600 text-white'
                : 'text-secondary-300 hover:bg-secondary-700 hover:text-white'
            }`
          }
        >
          <item.icon className="mr-3 h-5 w-5" />
          {item.name}
        </NavLink>
      ))}
    </div>
  </>
);

export default DashboardLayout;
