import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Dialog } from '@headlessui/react';
import { PlusIcon, MagnifyingGlassIcon, XMarkIcon, FunnelIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { exercisesApi } from '../../services/api';
import useAuthStore from '../../context/authStore';

const Exercises = () => {
  const { user } = useAuthStore();
  const [exercises, setExercises] = useState([]);
  const [muscleGroups, setMuscleGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const canCreateExercise = user?.role === 'TRAINER' || user?.role === 'ADMIN';

  const fetchExercises = async (page = 1) => {
    setIsLoading(true);
    try {
      const response = await exercisesApi.getAll({
        page,
        limit: pagination.limit,
        search: searchQuery || undefined,
        muscleGroup: selectedMuscleGroup || undefined,
      });
      setExercises(response.data.exercises);
      setPagination(response.data.pagination);
    } catch (error) {
      toast.error('Failed to fetch exercises');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const fetchMuscleGroups = async () => {
      try {
        const response = await exercisesApi.getMuscleGroups();
        setMuscleGroups(response.data);
      } catch (error) {
        console.error('Failed to fetch muscle groups:', error);
      }
    };
    fetchMuscleGroups();
  }, []);

  useEffect(() => {
    fetchExercises();
  }, [searchQuery, selectedMuscleGroup]);

  const onSubmit = async (data) => {
    try {
      await exercisesApi.create(data);
      toast.success('Exercise created successfully');
      setIsModalOpen(false);
      reset();
      fetchExercises();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create exercise');
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'Beginner':
        return 'badge-success';
      case 'Intermediate':
        return 'badge-warning';
      case 'Advanced':
        return 'badge-danger';
      default:
        return 'badge-primary';
    }
  };

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="section-title mb-0">Exercise Library</h1>
        {canCreateExercise && (
          <button className="btn-primary flex items-center gap-2" onClick={() => setIsModalOpen(true)}>
            <PlusIcon className="h-5 w-5" />
            Add Exercise
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-secondary-400" />
          <input
            type="text"
            className="input pl-10"
            placeholder="Search exercises..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="relative">
          <FunnelIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-secondary-400" />
          <select
            className="input pl-10 pr-8 appearance-none"
            value={selectedMuscleGroup}
            onChange={(e) => setSelectedMuscleGroup(e.target.value)}
          >
            <option value="">All Muscle Groups</option>
            {muscleGroups.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Exercises Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="h-40 bg-secondary-700 rounded-lg mb-4"></div>
              <div className="h-4 bg-secondary-700 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-secondary-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : exercises.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="w-16 h-16 bg-secondary-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-secondary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No exercises found</h3>
          <p className="text-secondary-400">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {exercises.map((exercise) => (
            <Link
              key={exercise.id}
              to={`/exercises/${exercise.id}`}
              className="card-hover overflow-hidden"
            >
              <div className="h-40 bg-gradient-to-br from-primary-600/20 to-purple-600/20 flex items-center justify-center">
                {exercise.imageUrl ? (
                  <img
                    src={exercise.imageUrl}
                    alt={exercise.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg className="w-16 h-16 text-primary-400/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-white mb-1">{exercise.name}</h3>
                <div className="flex flex-wrap gap-2 mb-2">
                  {exercise.muscleGroup && (
                    <span className="badge badge-primary">{exercise.muscleGroup}</span>
                  )}
                  {exercise.difficulty && (
                    <span className={`badge ${getDifficultyColor(exercise.difficulty)}`}>
                      {exercise.difficulty}
                    </span>
                  )}
                </div>
                {exercise.equipment && (
                  <p className="text-sm text-secondary-400">{exercise.equipment}</p>
                )}
                <p className="text-xs text-secondary-500 mt-2">
                  {exercise._count?.comments || 0} comments
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            className="btn-secondary"
            disabled={pagination.page === 1}
            onClick={() => fetchExercises(pagination.page - 1)}
          >
            Previous
          </button>
          <span className="text-secondary-400">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            className="btn-secondary"
            disabled={pagination.page === pagination.pages}
            onClick={() => fetchExercises(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      )}

      {/* Add Exercise Modal */}
      <Dialog open={isModalOpen} onClose={() => setIsModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/50" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <Dialog.Title className="text-xl font-semibold text-white">Add New Exercise</Dialog.Title>
              <button className="text-secondary-400 hover:text-white" onClick={() => setIsModalOpen(false)}>
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="label">Name *</label>
                <input
                  className={`input ${errors.name ? 'input-error' : ''}`}
                  {...register('name', { required: 'Name is required' })}
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input min-h-[100px]"
                  {...register('description')}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Muscle Group</label>
                  <select className="input" {...register('muscleGroup')}>
                    <option value="">Select...</option>
                    <option value="Chest">Chest</option>
                    <option value="Back">Back</option>
                    <option value="Shoulders">Shoulders</option>
                    <option value="Legs">Legs</option>
                    <option value="Arms">Arms</option>
                    <option value="Core">Core</option>
                    <option value="Cardio">Cardio</option>
                  </select>
                </div>

                <div>
                  <label className="label">Difficulty</label>
                  <select className="input" {...register('difficulty')}>
                    <option value="">Select...</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Equipment</label>
                <input
                  className="input"
                  placeholder="e.g., Barbell, Dumbbells, Bodyweight"
                  {...register('equipment')}
                />
              </div>

              <div>
                <label className="label">Video URL (YouTube)</label>
                <input
                  className="input"
                  placeholder="https://youtube.com/..."
                  {...register('videoUrl')}
                />
              </div>

              <div>
                <label className="label">Image URL</label>
                <input
                  className="input"
                  placeholder="https://..."
                  {...register('imageUrl')}
                />
              </div>

              <div>
                <label className="label">Instructions</label>
                <textarea
                  className="input min-h-[100px]"
                  placeholder="Step by step instructions..."
                  {...register('instructions')}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" className="btn-secondary flex-1" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1">
                  Add Exercise
                </button>
              </div>
            </form>
          </Dialog.Panel>
        </div>
      </Dialog>
    </div>
  );
};

export default Exercises;
