import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeftIcon, ChatBubbleLeftIcon, PlayIcon, TrashIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { exercisesApi } from '../../services/api';
import useAuthStore from '../../context/authStore';
import { useError } from '../../context/errorHandler';

const ExerciseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { handleError } = useError();
  const [exercise, setExercise] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const canDelete = user?.role === 'ADMIN';

  useEffect(() => {
    const fetchExercise = async () => {
      try {
        const response = await exercisesApi.getOne(id);
        setExercise(response.data);
      } catch (error) {
        handleError(error, 'Failed to load exercise');
        navigate('/exercises');
      } finally {
        setIsLoading(false);
      }
    };
    fetchExercise();
  }, [id, navigate, handleError]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await exercisesApi.addComment(id, newComment);
      setExercise((prev) => ({
        ...prev,
        comments: [response.data, ...(prev.comments || [])],
      }));
      setNewComment('');
      toast.success('Comment added');
    } catch (error) {
      handleError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await exercisesApi.deleteComment(id, commentId);
      setExercise((prev) => ({
        ...prev,
        comments: prev.comments.filter((c) => c.id !== commentId),
      }));
      toast.success('Comment deleted');
    } catch (error) {
      handleError(error);
    }
  };

  const handleDeleteExercise = async () => {
    if (!window.confirm('Are you sure you want to delete this exercise? This action cannot be undone.')) {
      return;
    }

    setIsDeleting(true);
    try {
      await exercisesApi.delete(id);
      toast.success('Exercise deleted successfully');
      navigate('/exercises');
    } catch (error) {
      handleError(error);
      setIsDeleting(false);
    }
  };

  const getYouTubeEmbedUrl = (url) => {
    if (!url) return null;
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/);
    return match ? `https://www.youtube.com/embed/${match[1]}` : null;
  };

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse">
          <div className="h-8 bg-secondary-700 rounded w-1/4 mb-6"></div>
          <div className="h-64 bg-secondary-700 rounded-xl mb-6"></div>
        </div>
      </div>
    );
  }

  if (!exercise) return null;

  const embedUrl = getYouTubeEmbedUrl(exercise.videoUrl);

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate('/exercises')}
          className="flex items-center gap-2 text-secondary-400 hover:text-white"
        >
          <ArrowLeftIcon className="h-5 w-5" />
          Back to Exercises
        </button>

        {canDelete && (
          <button
            onClick={handleDeleteExercise}
            disabled={isDeleting}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <TrashIcon className="h-5 w-5" />
            {isDeleting ? 'Deleting...' : 'Delete Exercise'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Video/Image */}
          {embedUrl ? (
            <div className="card overflow-hidden aspect-video">
              <iframe
                src={embedUrl}
                title={exercise.name}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          ) : exercise.imageUrl ? (
            <div className="card overflow-hidden">
              <img src={exercise.imageUrl} alt={exercise.name} className="w-full" />
            </div>
          ) : (
            <div className="card h-64 flex items-center justify-center bg-gradient-to-br from-primary-600/20 to-purple-600/20">
              <PlayIcon className="h-16 w-16 text-primary-400/50" />
            </div>
          )}

          {/* Exercise Info */}
          <div className="card p-6">
            <h1 className="text-2xl font-bold text-white mb-4">{exercise.name}</h1>

            <div className="flex flex-wrap gap-2 mb-4">
              {exercise.muscleGroup && (
                <span className="badge badge-primary">{exercise.muscleGroup}</span>
              )}
              {exercise.difficulty && (
                <span className={`badge ${
                  exercise.difficulty === 'Beginner' ? 'badge-success' :
                  exercise.difficulty === 'Intermediate' ? 'badge-warning' : 'badge-danger'
                }`}>
                  {exercise.difficulty}
                </span>
              )}
              {exercise.equipment && (
                <span className="badge badge-secondary bg-secondary-700 text-secondary-300">
                  {exercise.equipment}
                </span>
              )}
            </div>

            {exercise.description && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-white mb-2">Description</h2>
                <p className="text-secondary-300">{exercise.description}</p>
              </div>
            )}

            {exercise.instructions && (
              <div>
                <h2 className="text-lg font-semibold text-white mb-2">Instructions</h2>
                <p className="text-secondary-300 whitespace-pre-line">{exercise.instructions}</p>
              </div>
            )}
          </div>
        </div>

        {/* Comments Sidebar */}
        <div className="card p-6 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <ChatBubbleLeftIcon className="h-5 w-5 text-primary-400" />
            <h2 className="text-lg font-semibold text-white">
              Comments ({exercise.comments?.length || 0})
            </h2>
          </div>

          {/* Add Comment Form */}
          <form onSubmit={handleAddComment} className="mb-4">
            <textarea
              className="input min-h-[80px] mb-2"
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <button
              type="submit"
              className="btn-primary w-full"
              disabled={isSubmitting || !newComment.trim()}
            >
              {isSubmitting ? 'Adding...' : 'Add Comment'}
            </button>
          </form>

          {/* Comments List */}
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {exercise.comments?.length === 0 ? (
              <p className="text-secondary-400 text-center py-4">No comments yet</p>
            ) : (
              exercise.comments?.map((comment) => (
                <div key={comment.id} className="p-3 bg-secondary-700/50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm">
                        {comment.user?.firstName?.[0]}{comment.user?.lastName?.[0]}
                      </div>
                      <span className="text-sm font-medium text-white">
                        {comment.user?.firstName} {comment.user?.lastName}
                      </span>
                    </div>
                    {(comment.userId === user?.id || user?.role === 'ADMIN') && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  <p className="text-secondary-300 text-sm">{comment.content}</p>
                  <p className="text-xs text-secondary-500 mt-2">
                    {new Date(comment.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExerciseDetails;
