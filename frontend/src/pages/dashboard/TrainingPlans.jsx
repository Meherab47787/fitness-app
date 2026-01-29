import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Dialog } from '@headlessui/react';
import { PlusIcon, XMarkIcon, SparklesIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { trainingPlansApi, aiApi } from '../../services/api';
import useAuthStore from '../../context/authStore';

const TrainingPlans = () => {
  const { user } = useAuthStore();
  const [plans, setPlans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const { register: registerAi, handleSubmit: handleSubmitAi, formState: { errors: errorsAi } } = useForm();

  const canCreate = user?.role === 'TRAINER' || user?.role === 'ADMIN';

  const fetchPlans = async () => {
    setIsLoading(true);
    try {
      const response = await trainingPlansApi.getAll({ limit: 100 });
      setPlans(response.data.plans);
    } catch (error) {
      toast.error('Failed to fetch training plans');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const onSubmit = async (data) => {
    try {
      await trainingPlansApi.create(data);
      toast.success('Training plan created');
      setIsModalOpen(false);
      reset();
      fetchPlans();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create plan');
    }
  };

  const onGenerateAi = async (data) => {
    setIsGenerating(true);
    try {
      const response = await aiApi.generatePlan(data);
      toast.success('AI plan generated successfully!');
      setIsAiModalOpen(false);
      fetchPlans();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to generate plan');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this training plan?')) return;
    try {
      await trainingPlansApi.delete(id);
      toast.success('Plan deleted');
      fetchPlans();
    } catch (error) {
      toast.error('Failed to delete plan');
    }
  };

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="section-title mb-0">Training Plans</h1>
        {canCreate && (
          <div className="flex gap-2">
            <button className="btn-secondary flex items-center gap-2" onClick={() => setIsAiModalOpen(true)}>
              <SparklesIcon className="h-5 w-5" />
              AI Generate
            </button>
            <button className="btn-primary flex items-center gap-2" onClick={() => setIsModalOpen(true)}>
              <PlusIcon className="h-5 w-5" />
              New Plan
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-6 bg-secondary-700 rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-secondary-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="card p-12 text-center">
          <h3 className="text-lg font-medium text-white mb-2">No training plans yet</h3>
          <p className="text-secondary-400 mb-4">Create your first training plan or use AI to generate one</p>
          {canCreate && (
            <div className="flex gap-2 justify-center">
              <button className="btn-secondary" onClick={() => setIsAiModalOpen(true)}>
                <SparklesIcon className="h-5 w-5 mr-2 inline" />
                AI Generate
              </button>
              <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
                Create Plan
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <Link key={plan.id} to={`/training-plans/${plan.id}`} className="card-hover p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-white">{plan.name}</h3>
                  <p className="text-sm text-secondary-400 mt-1">{plan.goal || 'General fitness'}</p>
                </div>
                <div className="flex gap-1">
                  {plan.isAiGenerated && <span className="badge badge-primary">AI</span>}
                  {plan.isTemplate && <span className="badge badge-secondary bg-secondary-700">Template</span>}
                </div>
              </div>

              <p className="text-secondary-300 text-sm line-clamp-2 mb-4">{plan.description || 'No description'}</p>

              <div className="flex items-center justify-between text-sm">
                <span className="text-secondary-400">
                  {plan._count?.planExercises || 0} exercises
                </span>
                {plan.duration && (
                  <span className="text-secondary-400">{plan.duration} weeks</span>
                )}
              </div>

              {canCreate && plan.createdById === user?.id && (
                <button
                  onClick={(e) => { e.preventDefault(); handleDelete(plan.id); }}
                  className="mt-4 text-sm text-red-400 hover:text-red-300"
                >
                  Delete
                </button>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* Create Plan Modal */}
      <Dialog open={isModalOpen} onClose={() => setIsModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/50" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="card p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <Dialog.Title className="text-xl font-semibold text-white">Create Training Plan</Dialog.Title>
              <button onClick={() => setIsModalOpen(false)} className="text-secondary-400 hover:text-white">
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="label">Plan Name *</label>
                <input className={`input ${errors.name ? 'input-error' : ''}`} {...register('name', { required: true })} />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input min-h-[80px]" {...register('description')} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Duration (weeks)</label>
                  <input type="number" className="input" min="1" max="52" {...register('duration')} />
                </div>
                <div>
                  <label className="label">Goal</label>
                  <input className="input" placeholder="e.g., Muscle gain" {...register('goal')} />
                </div>
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="rounded" {...register('isTemplate')} />
                <span className="text-secondary-300">Save as template</span>
              </label>
              <div className="flex gap-3 pt-4">
                <button type="button" className="btn-secondary flex-1" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary flex-1">Create</button>
              </div>
            </form>
          </Dialog.Panel>
        </div>
      </Dialog>

      {/* AI Generate Modal */}
      <Dialog open={isAiModalOpen} onClose={() => setIsAiModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/50" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <Dialog.Title className="text-xl font-semibold text-white flex items-center gap-2">
                <SparklesIcon className="h-6 w-6 text-primary-400" />
                AI Plan Generator
              </Dialog.Title>
              <button onClick={() => setIsAiModalOpen(false)} className="text-secondary-400 hover:text-white">
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmitAi(onGenerateAi)} className="space-y-4">
              <div>
                <label className="label">Training Goal *</label>
                <select className={`input ${errorsAi.goal ? 'input-error' : ''}`} {...registerAi('goal', { required: true })}>
                  <option value="">Select a goal...</option>
                  <option value="Build muscle">Build muscle</option>
                  <option value="Lose weight">Lose weight</option>
                  <option value="Increase strength">Increase strength</option>
                  <option value="Improve endurance">Improve endurance</option>
                  <option value="General fitness">General fitness</option>
                </select>
              </div>
              <div>
                <label className="label">Fitness Level *</label>
                <select className={`input ${errorsAi.fitnessLevel ? 'input-error' : ''}`} {...registerAi('fitnessLevel', { required: true })}>
                  <option value="">Select level...</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Days per Week *</label>
                  <select className="input" {...registerAi('daysPerWeek', { required: true })}>
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>{n} days</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Duration (weeks) *</label>
                  <select className="input" {...registerAi('duration', { required: true })}>
                    {[4, 6, 8, 10, 12].map((n) => (
                      <option key={n} value={n}>{n} weeks</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Available Equipment</label>
                <input className="input" placeholder="e.g., Full gym, dumbbells only" {...registerAi('equipment')} />
              </div>
              <div>
                <label className="label">Restrictions/Injuries</label>
                <input className="input" placeholder="e.g., Lower back issues" {...registerAi('restrictions')} />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" className="btn-secondary flex-1" onClick={() => setIsAiModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary flex-1" disabled={isGenerating}>
                  {isGenerating ? 'Generating...' : 'Generate Plan'}
                </button>
              </div>
            </form>
          </Dialog.Panel>
        </div>
      </Dialog>
    </div>
  );
};

export default TrainingPlans;
