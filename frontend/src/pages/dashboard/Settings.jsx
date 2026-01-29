import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Tab } from '@headlessui/react';
import {
  UserCircleIcon,
  KeyIcon,
  BellIcon,
  TrashIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { authApi, notificationsApi } from '../../services/api';
import useAuthStore from '../../context/authStore';
import { format } from 'date-fns';

const Settings = () => {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="section-title mb-2">Settings</h1>
        <p className="text-secondary-400">Manage your account settings and preferences</p>
      </div>

      <Tab.Group selectedIndex={activeTab} onChange={setActiveTab}>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <Tab.List className="lg:w-64 space-y-1">
            {[
              { name: 'Profile', icon: UserCircleIcon },
              { name: 'Password', icon: KeyIcon },
              { name: 'Notifications', icon: BellIcon },
            ].map((tab) => (
              <Tab
                key={tab.name}
                className={({ selected }) =>
                  `w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                    selected
                      ? 'bg-primary-600 text-white'
                      : 'text-secondary-300 hover:bg-secondary-700'
                  }`
                }
              >
                <tab.icon className="h-5 w-5" />
                {tab.name}
              </Tab>
            ))}
          </Tab.List>

          {/* Content */}
          <Tab.Panels className="flex-1">
            <Tab.Panel>
              <ProfileTab />
            </Tab.Panel>
            <Tab.Panel>
              <PasswordTab />
            </Tab.Panel>
            <Tab.Panel>
              <NotificationsTab />
            </Tab.Panel>
          </Tab.Panels>
        </div>
      </Tab.Group>
    </div>
  );
};

const ProfileTab = () => {
  const { user, setUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      email: user?.email || '',
      phone: user?.phone || '',
    },
  });

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const response = await authApi.updateProfile(data);
      setUser(response.data.user);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card p-6">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-20 h-20 rounded-full bg-primary-600 flex items-center justify-center text-white text-2xl font-medium">
          {user?.firstName?.[0]}
          {user?.lastName?.[0]}
        </div>
        <div>
          <h2 className="text-xl font-semibold text-white">
            {user?.firstName} {user?.lastName}
          </h2>
          <p className="text-secondary-400 capitalize">{user?.role?.toLowerCase()}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">First Name</label>
            <input
              className={`input ${errors.firstName ? 'input-error' : ''}`}
              {...register('firstName', { required: 'Required' })}
            />
            {errors.firstName && (
              <p className="mt-1 text-sm text-red-400">{errors.firstName.message}</p>
            )}
          </div>

          <div>
            <label className="label">Last Name</label>
            <input
              className={`input ${errors.lastName ? 'input-error' : ''}`}
              {...register('lastName', { required: 'Required' })}
            />
            {errors.lastName && (
              <p className="mt-1 text-sm text-red-400">{errors.lastName.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="label">Email</label>
          <input
            type="email"
            className={`input ${errors.email ? 'input-error' : ''}`}
            {...register('email', {
              required: 'Required',
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: 'Invalid email address',
              },
            })}
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-400">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="label">Phone (Optional)</label>
          <input className="input" {...register('phone')} />
        </div>

        <div className="pt-4">
          <button
            type="submit"
            className="btn-primary"
            disabled={!isDirty || isLoading}
          >
            {isLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

const PasswordTab = () => {
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm();

  const newPassword = watch('newPassword');

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      await authApi.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      toast.success('Password changed successfully');
      reset();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to change password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white">Change Password</h2>
        <p className="text-secondary-400 text-sm mt-1">
          Ensure your account is using a strong password
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md">
        <div>
          <label className="label">Current Password</label>
          <input
            type="password"
            className={`input ${errors.currentPassword ? 'input-error' : ''}`}
            {...register('currentPassword', { required: 'Required' })}
          />
          {errors.currentPassword && (
            <p className="mt-1 text-sm text-red-400">{errors.currentPassword.message}</p>
          )}
        </div>

        <div>
          <label className="label">New Password</label>
          <input
            type="password"
            className={`input ${errors.newPassword ? 'input-error' : ''}`}
            {...register('newPassword', {
              required: 'Required',
              minLength: {
                value: 8,
                message: 'Password must be at least 8 characters',
              },
            })}
          />
          {errors.newPassword && (
            <p className="mt-1 text-sm text-red-400">{errors.newPassword.message}</p>
          )}
        </div>

        <div>
          <label className="label">Confirm New Password</label>
          <input
            type="password"
            className={`input ${errors.confirmPassword ? 'input-error' : ''}`}
            {...register('confirmPassword', {
              required: 'Required',
              validate: (value) =>
                value === newPassword || 'Passwords do not match',
            })}
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-red-400">{errors.confirmPassword.message}</p>
          )}
        </div>

        <div className="pt-4">
          <button type="submit" className="btn-primary" disabled={isLoading}>
            {isLoading ? 'Changing...' : 'Change Password'}
          </button>
        </div>
      </form>
    </div>
  );
};

const NotificationsTab = () => {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });

  const fetchNotifications = async (page = 1) => {
    try {
      const response = await notificationsApi.getAll({ page, limit: pagination.limit });
      setNotifications(response.data.notifications);
      setPagination(response.data.pagination);
    } catch (error) {
      toast.error('Failed to fetch notifications');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch (error) {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success('All notifications marked as read');
    } catch (error) {
      toast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationsApi.delete(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      toast.success('Notification deleted');
    } catch (error) {
      toast.error('Failed to delete notification');
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      NEW_MESSAGE: '💬',
      TRAINING_REMINDER: '🏋️',
      PLAN_UPDATE: '📋',
      PAYMENT: '💳',
      SYSTEM: '🔔',
    };
    return icons[type] || '🔔';
  };

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Notifications</h2>
          <p className="text-secondary-400 text-sm mt-1">
            Manage your notification history
          </p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <button
            onClick={handleMarkAllAsRead}
            className="btn-secondary text-sm flex items-center gap-2"
          >
            <CheckCircleIcon className="h-4 w-4" />
            Mark all as read
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse flex gap-4 p-4 bg-secondary-700/50 rounded-lg">
              <div className="w-10 h-10 bg-secondary-600 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-secondary-600 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-secondary-600 rounded w-1/4"></div>
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12">
          <BellIcon className="h-12 w-12 text-secondary-600 mx-auto mb-4" />
          <p className="text-secondary-400">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`flex items-start gap-4 p-4 rounded-lg transition-colors ${
                notification.isRead ? 'bg-secondary-800/50' : 'bg-secondary-700/50'
              }`}
            >
              <div className="text-2xl">{getNotificationIcon(notification.type)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={`font-medium ${notification.isRead ? 'text-secondary-300' : 'text-white'}`}>
                      {notification.title}
                    </p>
                    <p className="text-sm text-secondary-400 mt-1">
                      {notification.message}
                    </p>
                    <p className="text-xs text-secondary-500 mt-2">
                      {format(new Date(notification.createdAt), 'MMM d, yyyy h:mm a')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!notification.isRead && (
                      <button
                        onClick={() => handleMarkAsRead(notification.id)}
                        className="p-1 text-secondary-400 hover:text-white transition-colors"
                        title="Mark as read"
                      >
                        <CheckCircleIcon className="h-5 w-5" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(notification.id)}
                      className="p-1 text-secondary-400 hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            className="btn-secondary text-sm"
            disabled={pagination.page === 1}
            onClick={() => fetchNotifications(pagination.page - 1)}
          >
            Previous
          </button>
          <span className="text-secondary-400 text-sm">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            className="btn-secondary text-sm"
            disabled={pagination.page === pagination.pages}
            onClick={() => fetchNotifications(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Settings;
