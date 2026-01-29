import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeftIcon, ChatBubbleLeftIcon, CalendarIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { clientsApi, scheduledTrainingsApi } from '../../services/api';

const ClientDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [calendar, setCalendar] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchClient = async () => {
      try {
        const [clientRes, calendarRes] = await Promise.all([
          clientsApi.getOne(id),
          clientsApi.getCalendar(id, {
            startDate: new Date().toISOString(),
            endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          }),
        ]);
        setClient(clientRes.data);
        setCalendar(calendarRes.data);
      } catch (error) {
        toast.error('Failed to fetch client details');
        navigate('/clients');
      } finally {
        setIsLoading(false);
      }
    };

    fetchClient();
  }, [id, navigate]);

  const handleCompleteTraining = async (trainingId) => {
    try {
      await scheduledTrainingsApi.complete(trainingId);
      toast.success('Training marked as completed');
      setCalendar((prev) =>
        prev.map((t) =>
          t.id === trainingId ? { ...t, isCompleted: true, completedAt: new Date() } : t
        )
      );
    } catch (error) {
      toast.error('Failed to complete training');
    }
  };

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse">
          <div className="h-8 bg-secondary-700 rounded w-1/4 mb-6"></div>
          <div className="card p-6">
            <div className="h-16 w-16 bg-secondary-700 rounded-full mb-4"></div>
            <div className="h-6 bg-secondary-700 rounded w-1/2 mb-2"></div>
            <div className="h-4 bg-secondary-700 rounded w-1/3"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!client) return null;

  return (
    <div className="page-container">
      <button
        onClick={() => navigate('/clients')}
        className="flex items-center gap-2 text-secondary-400 hover:text-white mb-6"
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Back to Clients
      </button>

      {/* Client Info Card */}
      <div className="card p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary-600 flex items-center justify-center text-white text-xl font-medium">
              {client.firstName[0]}
              {client.lastName[0]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">
                {client.firstName} {client.lastName}
              </h1>
              <p className="text-secondary-400">{client.email}</p>
              {client.phone && <p className="text-secondary-400">{client.phone}</p>}
            </div>
          </div>

          <div className="flex gap-2">
            <Link
              to={`/chat/${client.id}`}
              className="btn-secondary flex items-center gap-2"
            >
              <ChatBubbleLeftIcon className="h-5 w-5" />
              Message
            </Link>
            <Link
              to={`/calendar?clientId=${client.id}`}
              className="btn-primary flex items-center gap-2"
            >
              <CalendarIcon className="h-5 w-5" />
              Schedule
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-secondary-700">
          <div>
            <p className="text-sm text-secondary-400">Status</p>
            <span className={`badge ${client.isActive ? 'badge-success' : 'badge-danger'} mt-1`}>
              {client.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div>
            <p className="text-sm text-secondary-400">Training Plans</p>
            <p className="text-lg font-semibold text-white">{client.trainingPlans?.length || 0}</p>
          </div>
          <div>
            <p className="text-sm text-secondary-400">Subscription</p>
            <span className={`badge ${
              client.subscription?.status === 'ACTIVE' ? 'badge-success' : 'badge-warning'
            } mt-1`}>
              {client.subscription?.status || 'Inactive'}
            </span>
          </div>
          <div>
            <p className="text-sm text-secondary-400">Member Since</p>
            <p className="text-lg font-semibold text-white">
              {new Date(client.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Training Plans */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Training Plans</h2>
          {client.trainingPlans?.length === 0 ? (
            <p className="text-secondary-400 text-center py-8">No training plans assigned</p>
          ) : (
            <div className="space-y-3">
              {client.trainingPlans?.map((plan) => (
                <Link
                  key={plan.id}
                  to={`/training-plans/${plan.id}`}
                  className="block p-4 bg-secondary-700/50 rounded-lg hover:bg-secondary-700 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-white">{plan.name}</h3>
                      <p className="text-sm text-secondary-400">{plan.goal || 'General fitness'}</p>
                    </div>
                    <span className="badge badge-primary">
                      {plan.planExercises?.length || 0} exercises
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Trainings */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Upcoming Trainings</h2>
          {calendar.length === 0 ? (
            <p className="text-secondary-400 text-center py-8">No upcoming trainings</p>
          ) : (
            <div className="space-y-3">
              {calendar.map((training) => (
                <div
                  key={training.id}
                  className="p-4 bg-secondary-700/50 rounded-lg"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-white">{training.title}</h3>
                      <p className="text-sm text-secondary-400">
                        {new Date(training.scheduledAt).toLocaleString()}
                      </p>
                    </div>
                    {training.isCompleted ? (
                      <span className="badge badge-success">Completed</span>
                    ) : (
                      <button
                        onClick={() => handleCompleteTraining(training.id)}
                        className="btn-secondary text-sm"
                      >
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientDetails;
