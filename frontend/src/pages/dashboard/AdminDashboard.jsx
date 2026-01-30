import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UsersIcon,
  UserGroupIcon,
  ClipboardDocumentListIcon,
  CalendarDaysIcon,
  CreditCardIcon,
  ChartBarIcon,
  TrophyIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { dashboardApi } from '../../services/api';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const response = await dashboardApi.getAdminStats();
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch admin stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAdminStats();
  }, []);

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-700 rounded w-1/4"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-24 bg-secondary-700 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page-container">
        <div className="card p-8 text-center">
          <p className="text-secondary-400">Failed to load admin dashboard</p>
        </div>
      </div>
    );
  }

  const { stats, registrationsByDay, recentActivity, topTrainers } = data;

  const statCards = [
    { name: 'Total Users', value: stats.totalUsers, icon: UsersIcon, color: 'bg-blue-500' },
    { name: 'Trainers', value: stats.totalTrainers, icon: UserGroupIcon, color: 'bg-purple-500' },
    { name: 'Clients', value: stats.totalClients, icon: UsersIcon, color: 'bg-green-500' },
    { name: 'Exercises', value: stats.totalExercises, icon: ClipboardDocumentListIcon, color: 'bg-orange-500' },
    { name: 'Training Plans', value: stats.totalPlans, icon: ClipboardDocumentListIcon, color: 'bg-pink-500' },
    { name: 'Scheduled Trainings', value: stats.totalTrainings, icon: CalendarDaysIcon, color: 'bg-cyan-500' },
    { name: 'Active Subscriptions', value: stats.activeSubscriptions, icon: CreditCardIcon, color: 'bg-emerald-500' },
    { name: 'New Users (30d)', value: stats.newUsersLast30Days, icon: ArrowTrendingUpIcon, color: 'bg-violet-500' },
  ];

  const userDistribution = [
    { name: 'Trainers', value: stats.totalTrainers },
    { name: 'Clients', value: stats.totalClients },
  ];

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
        <p className="text-secondary-400 mt-1">Platform overview and statistics</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat) => (
          <div key={stat.name} className="card p-4">
            <div className="flex items-center">
              <div className={`${stat.color} p-2 rounded-lg`}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
              <div className="ml-3">
                <p className="text-xs text-secondary-400">{stat.name}</p>
                <p className="text-xl font-bold text-white">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* User Registrations Chart */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-white mb-4">User Registrations (Last 7 Days)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={registrationsByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="day" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #374151',
                    borderRadius: '0.5rem',
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User Distribution */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-white mb-4">User Distribution</h2>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={userDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {userDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #374151',
                    borderRadius: '0.5rem',
                  }}
                  itemStyle={{ color: '#ffffff' }}
                  labelStyle={{ color: '#ffffff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Trainers */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrophyIcon className="h-5 w-5 text-yellow-400" />
            <h2 className="text-lg font-semibold text-white">Top Trainers</h2>
          </div>
          {topTrainers.length === 0 ? (
            <p className="text-secondary-400 text-center py-8">No trainers yet</p>
          ) : (
            <div className="space-y-3">
              {topTrainers.map((trainer, index) => (
                <div
                  key={trainer.id}
                  className="flex items-center justify-between p-3 bg-secondary-700/50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                      index === 0 ? 'bg-yellow-500 text-yellow-900' :
                      index === 1 ? 'bg-gray-300 text-gray-700' :
                      index === 2 ? 'bg-orange-400 text-orange-900' :
                      'bg-secondary-600 text-secondary-200'
                    }`}>
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-white">{trainer.name}</p>
                      <p className="text-xs text-secondary-400">{trainer.email}</p>
                    </div>
                  </div>
                  <span className="badge badge-primary">{trainer.clientCount} clients</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <ChartBarIcon className="h-5 w-5 text-primary-400" />
            <h2 className="text-lg font-semibold text-white">Recent Registrations</h2>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-secondary-400 text-center py-8">No recent activity</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {recentActivity.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 bg-secondary-700/50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium">
                      {user.firstName[0]}{user.lastName[0]}
                    </div>
                    <div>
                      <p className="font-medium text-white">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-secondary-400">{user.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`badge ${
                      user.role === 'TRAINER' ? 'badge-primary' :
                      user.role === 'CLIENT' ? 'badge-success' : 'badge-warning'
                    }`}>
                      {user.role}
                    </span>
                    <p className="text-xs text-secondary-500 mt-1">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats Summary */}
      <div className="mt-8 card p-6 bg-gradient-to-r from-primary-600/20 to-purple-600/20">
        <h2 className="text-lg font-semibold text-white mb-4">30-Day Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-3xl font-bold text-white">{stats.newUsersLast30Days}</p>
            <p className="text-sm text-secondary-400">New Users</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-white">{stats.completedTrainingsLast30Days}</p>
            <p className="text-sm text-secondary-400">Workouts Completed</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-white">{stats.activeSubscriptions}</p>
            <p className="text-sm text-secondary-400">Active Subscriptions</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-white">
              {stats.totalUsers > 0 ? Math.round((stats.activeSubscriptions / stats.totalUsers) * 100) : 0}%
            </p>
            <p className="text-sm text-secondary-400">Subscription Rate</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
