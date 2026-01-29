import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Dialog } from '@headlessui/react';
import { PlusIcon, MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { clientsApi } from '../../services/api';

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const fetchClients = async (page = 1) => {
    setIsLoading(true);
    try {
      const response = await clientsApi.getAll({
        page,
        limit: pagination.limit,
        search: searchQuery || undefined,
      });
      setClients(response.data.clients);
      setPagination(response.data.pagination);
    } catch (error) {
      toast.error('Failed to fetch clients');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [searchQuery]);

  const onSubmit = async (data) => {
    try {
      await clientsApi.create(data);
      toast.success('Client added successfully');
      setIsModalOpen(false);
      reset();
      fetchClients();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to add client');
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      await clientsApi.delete(id);
      toast.success('Client deleted');
      fetchClients();
    } catch (error) {
      toast.error('Failed to delete client');
    }
  };

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="section-title mb-0">Clients</h1>
        <button className="btn-primary flex items-center gap-2" onClick={() => setIsModalOpen(true)}>
          <PlusIcon className="h-5 w-5" />
          Add Client
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-secondary-400" />
        <input
          type="text"
          className="input pl-10"
          placeholder="Search clients..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Clients Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-12 w-12 bg-secondary-700 rounded-full mb-4"></div>
              <div className="h-4 bg-secondary-700 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-secondary-700 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="w-16 h-16 bg-secondary-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-secondary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No clients yet</h3>
          <p className="text-secondary-400 mb-4">Add your first client to get started</p>
          <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
            Add Client
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map((client) => (
            <Link
              key={client.id}
              to={`/clients/${client.id}`}
              className="card-hover p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center">
                  <div className="w-12 h-12 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium">
                    {client.firstName[0]}
                    {client.lastName[0]}
                  </div>
                  <div className="ml-4">
                    <h3 className="font-semibold text-white">
                      {client.firstName} {client.lastName}
                    </h3>
                    <p className="text-sm text-secondary-400">{client.email}</p>
                  </div>
                </div>
                <span className={`badge ${client.isActive ? 'badge-success' : 'badge-danger'}`}>
                  {client.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="mt-4 pt-4 border-t border-secondary-700 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-secondary-400">Training Plans</p>
                  <p className="text-lg font-semibold text-white">{client._count?.trainingPlans || 0}</p>
                </div>
                <div>
                  <p className="text-xs text-secondary-400">Scheduled</p>
                  <p className="text-lg font-semibold text-white">{client._count?.scheduledTrainings || 0}</p>
                </div>
              </div>

              <button
                className="mt-4 text-sm text-red-400 hover:text-red-300"
                onClick={(e) => {
                  e.preventDefault();
                  handleDelete(client.id, `${client.firstName} ${client.lastName}`);
                }}
              >
                Delete
              </button>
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
            onClick={() => fetchClients(pagination.page - 1)}
          >
            Previous
          </button>
          <span className="text-secondary-400">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            className="btn-secondary"
            disabled={pagination.page === pagination.pages}
            onClick={() => fetchClients(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      )}

      {/* Add Client Modal */}
      <Dialog open={isModalOpen} onClose={() => setIsModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/50" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="card p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <Dialog.Title className="text-xl font-semibold text-white">Add New Client</Dialog.Title>
              <button className="text-secondary-400 hover:text-white" onClick={() => setIsModalOpen(false)}>
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">First Name</label>
                  <input
                    className={`input ${errors.firstName ? 'input-error' : ''}`}
                    {...register('firstName', { required: 'Required' })}
                  />
                </div>
                <div>
                  <label className="label">Last Name</label>
                  <input
                    className={`input ${errors.lastName ? 'input-error' : ''}`}
                    {...register('lastName', { required: 'Required' })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  className={`input ${errors.email ? 'input-error' : ''}`}
                  {...register('email', { required: 'Required' })}
                />
              </div>

              <div>
                <label className="label">Phone (Optional)</label>
                <input className="input" {...register('phone')} />
              </div>

              <div>
                <label className="label">Temporary Password</label>
                <input
                  type="password"
                  className={`input ${errors.password ? 'input-error' : ''}`}
                  placeholder="Leave blank for default"
                  {...register('password', {
                    minLength: { value: 8, message: 'Min 8 characters' },
                  })}
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-red-400">{errors.password.message}</p>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" className="btn-secondary flex-1" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1">
                  Add Client
                </button>
              </div>
            </form>
          </Dialog.Panel>
        </div>
      </Dialog>
    </div>
  );
};

export default Clients;
