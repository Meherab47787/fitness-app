import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeftIcon, PlusIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { trainingPlansApi, exercisesApi } from '../../services/api';
import useAuthStore from '../../context/authStore';

const TrainingPlanDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [plan, setPlan] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddExercise, setShowAddExercise] = useState(false);

  const canEdit = user?.role === 'TRAINER' || user?.role === 'ADMIN';
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [planRes, exercisesRes] = await Promise.all([
          trainingPlansApi.getOne(id),
          exercisesApi.getAll({ limit: 100 }),
        ]);
        setPlan(planRes.data);
        setExercises(exercisesRes.data.exercises);
      } catch (error) {
        toast.error('Failed to load training plan');
        navigate('/training-plans');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [id, navigate]);

  const handleAddExercise = async (exerciseId, dayOfWeek) => {
    try {
      const response = await trainingPlansApi.addExercise(id, {
        exerciseId,
        dayOfWeek,
        sets: 3,
        reps: '10-12',
      });
      setPlan((prev) => ({
        ...prev,
        planExercises: [...prev.planExercises, response.data],
      }));
      setShowAddExercise(false);
      toast.success('Exercise added');
    } catch (error) {
      toast.error('Failed to add exercise');
    }
  };

  const handleRemoveExercise = async (planExerciseId) => {
    try {
      await trainingPlansApi.removeExercise(id, planExerciseId);
      setPlan((prev) => ({
        ...prev,
        planExercises: prev.planExercises.filter((pe) => pe.id !== planExerciseId),
      }));
      toast.success('Exercise removed');
    } catch (error) {
      toast.error('Failed to remove exercise');
    }
  };

  const groupedExercises = plan?.planExercises?.reduce((acc, pe) => {
    const day = pe.dayOfWeek ?? 0;
    if (!acc[day]) acc[day] = [];
    acc[day].push(pe);
    return acc;
  }, {}) || {};

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse">
          <div className="h-8 bg-secondary-700 rounded w-1/4 mb-6"></div>
          <div className="h-48 bg-secondary-700 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (!plan) return null;

  return (
    <div className="page-container">
      <button
        onClick={() => navigate('/training-plans')}
        className="flex items-center gap-2 text-secondary-400 hover:text-white mb-6"
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Back to Training Plans
      </button>

      {/* Plan Header */}
      <div className="card p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-2xl font-bold text-white">{plan.name}</h1>
              {plan.isAiGenerated && <span className="badge badge-primary">AI Generated</span>}
              {plan.isTemplate && <span className="badge badge-secondary bg-secondary-700">Template</span>}
            </div>
            <p className="text-secondary-400">{plan.description || 'No description'}</p>
          </div>
          {canEdit && (
            <button
              className="btn-primary flex items-center gap-2"
              onClick={() => setShowAddExercise(true)}
            >
              <PlusIcon className="h-5 w-5" />
              Add Exercise
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-secondary-700">
          <div>
            <p className="text-sm text-secondary-400">Goal</p>
            <p className="text-white font-medium">{plan.goal || 'General fitness'}</p>
          </div>
          <div>
            <p className="text-sm text-secondary-400">Duration</p>
            <p className="text-white font-medium">{plan.duration || '-'} weeks</p>
          </div>
          <div>
            <p className="text-sm text-secondary-400">Exercises</p>
            <p className="text-white font-medium">{plan.planExercises?.length || 0}</p>
          </div>
          <div>
            <p className="text-sm text-secondary-400">Created By</p>
            <p className="text-white font-medium">
              {plan.createdBy ? `${plan.createdBy.firstName} ${plan.createdBy.lastName}` : 'Unknown'}
            </p>
          </div>
        </div>
      </div>

      {/* Weekly Schedule */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {daysOfWeek.map((day, index) => (
          <div key={day} className="card p-4">
            <h3 className="font-semibold text-white mb-3">{day}</h3>
            <div className="space-y-2">
              {groupedExercises[index]?.length ? (
                groupedExercises[index].map((pe) => (
                  <div key={pe.id} className="p-3 bg-secondary-700/50 rounded-lg">
                    <div className="flex items-start justify-between">
                      <Link to={`/exercises/${pe.exercise?.id}`} className="font-medium text-white hover:text-primary-400">
                        {pe.exercise?.name}
                      </Link>
                      {canEdit && (
                        <button
                          onClick={() => handleRemoveExercise(pe.id)}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2 mt-2 text-xs text-secondary-400">
                      {pe.sets && <span>{pe.sets} sets</span>}
                      {pe.reps && <span>× {pe.reps}</span>}
                      {pe.restSeconds && <span>({pe.restSeconds}s rest)</span>}
                    </div>
                    {pe.notes && <p className="text-xs text-secondary-500 mt-1">{pe.notes}</p>}
                  </div>
                ))
              ) : (
                <p className="text-secondary-500 text-sm">Rest day</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add Exercise Dropdown */}
      {showAddExercise && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="card p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-white mb-4">Add Exercise</h3>
            <div className="mb-4">
              <label className="label">Select Day</label>
              <select id="addExerciseDay" className="input">
                {daysOfWeek.map((day, i) => (
                  <option key={i} value={i}>{day}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {exercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => {
                    const day = parseInt(document.getElementById('addExerciseDay').value);
                    handleAddExercise(ex.id, day);
                  }}
                  className="w-full p-3 text-left bg-secondary-700/50 hover:bg-secondary-700 rounded-lg transition-colors"
                >
                  <span className="text-white">{ex.name}</span>
                  <span className="text-xs text-secondary-400 ml-2">{ex.muscleGroup}</span>
                </button>
              ))}
            </div>
            <button className="btn-secondary w-full mt-4" onClick={() => setShowAddExercise(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainingPlanDetails;
