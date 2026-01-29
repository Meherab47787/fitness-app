import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UsersIcon,
  ClipboardDocumentListIcon,
  CalendarDaysIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import useAuthStore from '../../context/authStore';
import { clientsApi, trainingPlansApi, scheduledTrainingsApi } from '../../services/api';

const Dashboard = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    clients: 0,
    plans: 0,
    upcomingTrainings: 0,
    completedTrainings: 0,
  });
  const [recentTrainings, setRecentTrainings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [trainingsRes, plansRes] = await Promise.all([
          scheduledTrainingsApi.getAll({ limit: 5 }),
          trainingPlansApi.getAll({ limit: 100 }),
        ]);

        let clientCount = 0;
        if (user?.role === 'TRAINER' || user?.role === 'ADMIN') {
          const clientsRes = await clientsApi.getAll({ limit: 1 });
          clientCount = clientsRes.data.pagination.total;
        }

        const upcomingTrainings = trainingsRes.data.trainings.filter(
          (t) => !t.isCompleted && new Date(t.scheduledAt) >= new Date()
        );

        setStats({
          clients: clientCount,
          plans: plansRes.data.pagination.total,
          upcomingTrainings: upcomingTrainings.length,
          completedTrainings: trainingsRes.data.trainings.filter((t) => t.isCompleted).length,
        });

        setRecentTrainings(trainingsRes.data.trainings);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, [user?.role]);

  const chartData = [
    { name: 'Mon', workouts: 2 },
    { name: 'Tue', workouts: 3 },
    { name: 'Wed', workouts: 1 },
    { name: 'Thu', workouts: 4 },
    { name: 'Fri', workouts: 2 },
    { name: 'Sat', workouts: 5 },
    { name: 'Sun', workouts: 3 },
  ];

  const statCards = [
    ...(user?.role === 'TRAINER' || user?.role === 'ADMIN'
      ? [{ name: 'Total Clients', value: stats.clients, icon: UsersIcon, href: '/clients', color: 'bg-blue-500' }]
      : []),
    { name: 'Training Plans', value: stats.plans, icon: ClipboardDocumentListIcon, href: '/training-plans', color: 'bg-purple-500' },
    { name: 'Upcoming Trainings', value: stats.upcomingTrainings, icon: CalendarDaysIcon, href: '/calendar', color: 'bg-green-500' },
    { name: 'Completed', value: stats.completedTrainings, icon: ChartBarIcon, href: '/calendar', color: 'bg-orange-500' },
  ];

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-700 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-secondary-700 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">
          Welcome back, {user?.firstName}!
        </h1>
        <p className="text-secondary-400 mt-1">
          Here&apos;s what&apos;s happening with your fitness journey.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => (
          <Link
            key={stat.name}
            to={stat.href}
            className="card p-6 hover:border-secondary-600 transition-all"
          >
            <div className="flex items-center">
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-secondary-400">{stat.name}</p>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Chart */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Weekly Activity</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #374151',
                    borderRadius: '0.5rem',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="workouts"
                  stroke="#6366f1"
                  fill="#6366f1"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Trainings */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Recent Trainings</h2>
            <Link to="/calendar" className="text-sm link">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {recentTrainings.length === 0 ? (
              <p className="text-secondary-400 text-center py-8">
                No trainings scheduled yet
              </p>
            ) : (
              recentTrainings.map((training) => (
                <div
                  key={training.id}
                  className="flex items-center justify-between p-3 bg-secondary-700/50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-white">{training.title}</p>
                    <p className="text-sm text-secondary-400">
                      {new Date(training.scheduledAt).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <span
                    className={`badge ${
                      training.isCompleted ? 'badge-success' : 'badge-primary'
                    }`}
                  >
                    {training.isCompleted ? 'Completed' : 'Scheduled'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/training-plans" className="card-hover p-4 text-center">
            <ClipboardDocumentListIcon className="h-8 w-8 text-primary-400 mx-auto mb-2" />
            <p className="text-white font-medium">Create Training Plan</p>
          </Link>
          <Link to="/ai-trainer" className="card-hover p-4 text-center">
            <svg
              className="h-8 w-8 text-primary-400 mx-auto mb-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
            <p className="text-white font-medium">AI Training Assistant</p>
          </Link>
          <Link to="/calendar" className="card-hover p-4 text-center">
            <CalendarDaysIcon className="h-8 w-8 text-primary-400 mx-auto mb-2" />
            <p className="text-white font-medium">Schedule Training</p>
          </Link>
          <Link to="/exercises" className="card-hover p-4 text-center">
            <svg
              className="h-8 w-8 text-primary-400 mx-auto mb-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
              />
            </svg>
            <p className="text-white font-medium">Browse Exercises</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
