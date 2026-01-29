import { useState, useEffect, useCallback } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { Dialog } from '@headlessui/react';
import { useForm } from 'react-hook-form';
import {
  PlusIcon,
  XMarkIcon,
  CheckCircleIcon,
  TrashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { scheduledTrainingsApi, trainingPlansApi } from '../../services/api';
import useAuthStore from '../../context/authStore';
import { useError } from '../../context/errorHandler';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = { 'en-US': enUS };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const Calendar = () => {
  const { user } = useAuthStore();
  const { handleError } = useError();
  const [events, setEvents] = useState([]);
  const [trainingPlans, setTrainingPlans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm();

  const fetchTrainings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const startDate = startOfMonth(subMonths(currentDate, 1));
      const endDate = endOfMonth(addMonths(currentDate, 1));

      const response = await scheduledTrainingsApi.getAll({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });

      const trainings = response.data?.trainings || [];
      const calendarEvents = trainings.map((training) => ({
        id: training.id,
        title: training.title,
        start: new Date(training.scheduledAt),
        end: new Date(new Date(training.scheduledAt).getTime() + (training.duration || 60) * 60000),
        isCompleted: training.isCompleted,
        notes: training.notes,
        description: training.description,
        plan: training.plan,
        resource: training,
      }));

      setEvents(calendarEvents);
    } catch (err) {
      setError('Failed to load trainings');
      handleError(err, 'Failed to load trainings');
    } finally {
      setIsLoading(false);
    }
  }, [currentDate, handleError]);

  const fetchTrainingPlans = async () => {
  try {
    const response = await trainingPlansApi.getAll({ limit: 100 });

    const plans = Array.isArray(response.data?.trainingPlans)
      ? response.data.trainingPlans
      : [];

    setTrainingPlans(plans);
  } catch (err) {
    console.error('Failed to fetch training plans:', err);
    setTrainingPlans([]); // ← important
  }
};

  useEffect(() => {
    fetchTrainings();
    fetchTrainingPlans();
  }, [fetchTrainings]);

  const handleSelectSlot = ({ start }) => {
    setSelectedSlot(start);
    setValue('scheduledAt', format(start, "yyyy-MM-dd'T'HH:mm"));
    setIsModalOpen(true);
  };

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setIsViewModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      await scheduledTrainingsApi.create({
        title: data.title,
        description: data.description || undefined,
        scheduledAt: new Date(data.scheduledAt).toISOString(),
        duration: parseInt(data.duration) || 60,
        planId: data.planId || undefined,
      });
      toast.success('Training scheduled successfully');
      setIsModalOpen(false);
      reset();
      fetchTrainings();
    } catch (err) {
      handleError(err);
    }
  };

  const openCompleteModal = () => {
    setCompletionNotes('');
    setIsViewModalOpen(false);
    setIsCompleteModalOpen(true);
  };

  const handleComplete = async () => {
    if (!selectedEvent) return;

    try {
      await scheduledTrainingsApi.complete(selectedEvent.id, completionNotes);
      toast.success('Training marked as completed');
      setIsCompleteModalOpen(false);
      setCompletionNotes('');
      fetchTrainings();
    } catch (err) {
      handleError(err, 'Failed to complete training');
    }
  };

  const completedTrainings = events
    .filter((e) => e.isCompleted)
    .sort((a, b) => new Date(b.start) - new Date(a.start));

  const handleDelete = async () => {
    if (!selectedEvent) return;
    if (!window.confirm('Are you sure you want to delete this training?')) return;

    try {
      await scheduledTrainingsApi.delete(selectedEvent.id);
      toast.success('Training deleted');
      setIsViewModalOpen(false);
      fetchTrainings();
    } catch (err) {
      handleError(err, 'Failed to delete training');
    }
  };

  const eventStyleGetter = (event) => {
    let backgroundColor = '#6366f1';
    if (event.isCompleted) {
      backgroundColor = '#22c55e';
    } else if (new Date(event.start) < new Date()) {
      backgroundColor = '#ef4444';
    }

    return {
      style: {
        backgroundColor,
        borderRadius: '6px',
        opacity: 0.9,
        color: 'white',
        border: 'none',
        padding: '2px 6px',
      },
    };
  };

  const handleNavigate = (newDate) => {
    setCurrentDate(newDate);
  };

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="section-title mb-0">Training Calendar</h1>
        <button
          className="btn-primary flex items-center gap-2"
          onClick={() => {
            reset();
            setValue('scheduledAt', format(new Date(), "yyyy-MM-dd'T'HH:mm"));
            setIsModalOpen(true);
          }}
        >
          <PlusIcon className="h-5 w-5" />
          Schedule Training
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-primary-600"></div>
          <span className="text-sm text-secondary-300">Upcoming</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-500"></div>
          <span className="text-sm text-secondary-300">Completed</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-500"></div>
          <span className="text-sm text-secondary-300">Missed</span>
        </div>
      </div>

      {/* Calendar */}
      <div className="card p-4">
        {isLoading ? (
          <div className="h-[600px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
          </div>
        ) : error ? (
          <div className="h-[600px] flex flex-col items-center justify-center text-center">
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => fetchTrainings()}
              className="btn-primary"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="h-[600px] calendar-dark">
            <BigCalendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              selectable
              onSelectSlot={handleSelectSlot}
              onSelectEvent={handleSelectEvent}
              eventPropGetter={eventStyleGetter}
              onNavigate={handleNavigate}
              date={currentDate}
              views={['month', 'week', 'day']}
              defaultView="month"
              components={{
                toolbar: CustomToolbar,
              }}
            />
          </div>
        )}
      </div>

      {/* Schedule Training Modal */}
      <Dialog open={isModalOpen} onClose={() => setIsModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/50" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="card p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <Dialog.Title className="text-xl font-semibold text-white">
                Schedule Training
              </Dialog.Title>
              <button
                className="text-secondary-400 hover:text-white"
                onClick={() => setIsModalOpen(false)}
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="label">Title *</label>
                <input
                  className={`input ${errors.title ? 'input-error' : ''}`}
                  placeholder="e.g., Upper Body Workout"
                  {...register('title', { required: 'Title is required' })}
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-400">{errors.title.message}</p>
                )}
              </div>

              <div>
                <label className="label">Date & Time *</label>
                <input
                  type="datetime-local"
                  className={`input ${errors.scheduledAt ? 'input-error' : ''}`}
                  {...register('scheduledAt', { required: 'Date is required' })}
                />
              </div>

              <div>
                <label className="label">Duration (minutes)</label>
                <input
                  type="number"
                  className="input"
                  placeholder="60"
                  defaultValue={60}
                  {...register('duration')}
                />
              </div>

              <div>
                <label className="label">Training Plan (Optional)</label>
                <select className="input" {...register('planId')}>
                  <option value="">Select a plan...</option>
                  {trainingPlans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Description (Optional)</label>
                <textarea
                  className="input min-h-[100px]"
                  placeholder="Additional notes..."
                  {...register('description')}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  className="btn-secondary flex-1"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1">
                  Schedule
                </button>
              </div>
            </form>
          </Dialog.Panel>
        </div>
      </Dialog>

      {/* View Training Modal */}
      <Dialog open={isViewModalOpen} onClose={() => setIsViewModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/50" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="card p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <Dialog.Title className="text-xl font-semibold text-white">
                Training Details
              </Dialog.Title>
              <button
                className="text-secondary-400 hover:text-white"
                onClick={() => setIsViewModalOpen(false)}
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            {selectedEvent && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">{selectedEvent.title}</h3>
                  <span
                    className={`badge mt-2 ${
                      selectedEvent.isCompleted ? 'badge-success' : 'badge-primary'
                    }`}
                  >
                    {selectedEvent.isCompleted ? 'Completed' : 'Scheduled'}
                  </span>
                </div>

                <div className="space-y-2 text-secondary-300">
                  <p>
                    <span className="font-medium text-white">Date:</span>{' '}
                    {format(selectedEvent.start, 'EEEE, MMMM d, yyyy')}
                  </p>
                  <p>
                    <span className="font-medium text-white">Time:</span>{' '}
                    {format(selectedEvent.start, 'h:mm a')} - {format(selectedEvent.end, 'h:mm a')}
                  </p>
                  {selectedEvent.description && (
                    <p>
                      <span className="font-medium text-white">Description:</span>{' '}
                      {selectedEvent.description}
                    </p>
                  )}
                  {selectedEvent.plan && (
                    <p>
                      <span className="font-medium text-white">Plan:</span>{' '}
                      {selectedEvent.plan.name}
                    </p>
                  )}
                  {selectedEvent.notes && (
                    <div className="mt-4 p-3 bg-secondary-700/50 rounded-lg">
                      <span className="font-medium text-white block mb-1">Completion Notes:</span>
                      <p className="text-secondary-300 text-sm">{selectedEvent.notes}</p>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-4">
                  {!selectedEvent.isCompleted && (
                    <button
                      className="btn-primary flex-1 flex items-center justify-center gap-2"
                      onClick={openCompleteModal}
                    >
                      <CheckCircleIcon className="h-5 w-5" />
                      Complete
                    </button>
                  )}
                  <button
                    className="btn-danger flex-1 flex items-center justify-center gap-2"
                    onClick={handleDelete}
                  >
                    <TrashIcon className="h-5 w-5" />
                    Delete
                  </button>
                </div>
              </div>
            )}
          </Dialog.Panel>
        </div>
      </Dialog>

      {/* Complete Training Modal */}
      <Dialog open={isCompleteModalOpen} onClose={() => setIsCompleteModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/50" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="card p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <Dialog.Title className="text-xl font-semibold text-white">
                Complete Training
              </Dialog.Title>
              <button
                className="text-secondary-400 hover:text-white"
                onClick={() => setIsCompleteModalOpen(false)}
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-green-600/10 border border-green-600/30 rounded-lg">
                <div className="flex items-center gap-2 text-green-400 mb-1">
                  <CheckCircleIcon className="h-5 w-5" />
                  <span className="font-medium">Great job!</span>
                </div>
                <p className="text-secondary-300 text-sm">
                  You're about to mark "{selectedEvent?.title}" as completed.
                </p>
              </div>

              <div>
                <label className="label">Workout Notes (Optional)</label>
                <textarea
                  className="input min-h-[120px]"
                  placeholder="How did it go? Any notes about the workout, weights used, how you felt..."
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  className="btn-secondary flex-1"
                  onClick={() => setIsCompleteModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                  onClick={handleComplete}
                >
                  <CheckCircleIcon className="h-5 w-5" />
                  Complete Training
                </button>
              </div>
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>

      {/* Workout History Section */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Workout History</h2>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-sm text-primary-400 hover:text-primary-300"
          >
            {showHistory ? 'Hide History' : 'Show History'}
          </button>
        </div>

        {showHistory && (
          <div className="card p-4">
            {completedTrainings.length === 0 ? (
              <p className="text-center text-secondary-400 py-8">
                No completed workouts yet. Start training!
              </p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {completedTrainings.map((training) => (
                  <div
                    key={training.id}
                    className="p-4 bg-secondary-700/50 rounded-lg hover:bg-secondary-700 transition-colors cursor-pointer"
                    onClick={() => {
                      setSelectedEvent(training);
                      setIsViewModalOpen(true);
                    }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <CheckCircleIcon className="h-5 w-5 text-green-400" />
                          <h3 className="font-medium text-white">{training.title}</h3>
                        </div>
                        <p className="text-sm text-secondary-400 mt-1">
                          {format(training.start, 'EEEE, MMM d, yyyy • h:mm a')}
                        </p>
                        {training.notes && (
                          <p className="text-sm text-secondary-300 mt-2 line-clamp-2">
                            {training.notes}
                          </p>
                        )}
                      </div>
                      {training.plan && (
                        <span className="badge badge-primary text-xs ml-2">
                          {training.plan.name}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        .calendar-dark .rbc-calendar {
          background: transparent;
          color: #e2e8f0;
        }
        .calendar-dark .rbc-header {
          background: #1e293b;
          color: #e2e8f0;
          padding: 10px;
          border-color: #334155;
        }
        .calendar-dark .rbc-month-view,
        .calendar-dark .rbc-time-view {
          border-color: #334155;
        }
        .calendar-dark .rbc-day-bg {
          background: #0f172a;
        }
        .calendar-dark .rbc-off-range-bg {
          background: #0c1222;
        }
        .calendar-dark .rbc-today {
          background: #1e293b;
        }
        .calendar-dark .rbc-month-row,
        .calendar-dark .rbc-day-bg,
        .calendar-dark .rbc-time-content,
        .calendar-dark .rbc-time-header-content,
        .calendar-dark .rbc-timeslot-group {
          border-color: #334155;
        }
        .calendar-dark .rbc-date-cell {
          color: #94a3b8;
          padding: 4px 8px;
        }
        .calendar-dark .rbc-date-cell.rbc-now {
          color: #6366f1;
          font-weight: bold;
        }
        .calendar-dark .rbc-toolbar button {
          color: #e2e8f0;
          border-color: #334155;
          background: #1e293b;
        }
        .calendar-dark .rbc-toolbar button:hover {
          background: #334155;
        }
        .calendar-dark .rbc-toolbar button.rbc-active {
          background: #6366f1;
          border-color: #6366f1;
        }
        .calendar-dark .rbc-event {
          font-size: 12px;
        }
        .calendar-dark .rbc-show-more {
          color: #6366f1;
        }
        .calendar-dark .rbc-time-slot {
          border-color: #334155;
        }
        .calendar-dark .rbc-label {
          color: #94a3b8;
        }
        .calendar-dark .rbc-current-time-indicator {
          background: #ef4444;
        }
      `}</style>
    </div>
  );
};

const CustomToolbar = ({ label, onNavigate, onView, view }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
    <div className="flex items-center gap-2">
      <button
        className="p-2 rounded-lg bg-secondary-700 text-white hover:bg-secondary-600"
        onClick={() => onNavigate('PREV')}
      >
        <ChevronLeftIcon className="h-5 w-5" />
      </button>
      <button
        className="px-4 py-2 rounded-lg bg-secondary-700 text-white hover:bg-secondary-600"
        onClick={() => onNavigate('TODAY')}
      >
        Today
      </button>
      <button
        className="p-2 rounded-lg bg-secondary-700 text-white hover:bg-secondary-600"
        onClick={() => onNavigate('NEXT')}
      >
        <ChevronRightIcon className="h-5 w-5" />
      </button>
      <span className="ml-4 text-lg font-semibold text-white">{label}</span>
    </div>

    <div className="flex rounded-lg overflow-hidden border border-secondary-700">
      {['month', 'week', 'day'].map((v) => (
        <button
          key={v}
          className={`px-4 py-2 text-sm font-medium capitalize ${
            view === v
              ? 'bg-primary-600 text-white'
              : 'bg-secondary-700 text-secondary-300 hover:bg-secondary-600'
          }`}
          onClick={() => onView(v)}
        >
          {v}
        </button>
      ))}
    </div>
  </div>
);

export default Calendar;
