import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Tab } from '@headlessui/react';
import {
  SparklesIcon,
  PaperAirplaneIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { aiApi, clientsApi } from '../../services/api';
import useAuthStore from '../../context/authStore';

const AITrainer = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="section-title mb-2">AI Training Assistant</h1>
        <p className="text-secondary-400">
          Powered by Gemini AI to help you create personalized training plans
        </p>
      </div>

      <Tab.Group selectedIndex={activeTab} onChange={setActiveTab}>
        <Tab.List className="flex gap-2 mb-6">
          {['Generate Plan', 'AI Chat'].map((tab) => (
            <Tab
              key={tab}
              className={({ selected }) =>
                `px-4 py-2 rounded-lg font-medium transition-colors ${
                  selected
                    ? 'bg-primary-600 text-white'
                    : 'bg-secondary-700 text-secondary-300 hover:bg-secondary-600'
                }`
              }
            >
              {tab}
            </Tab>
          ))}
        </Tab.List>

        <Tab.Panels>
          <Tab.Panel>
            <GeneratePlanTab user={user} />
          </Tab.Panel>
          <Tab.Panel>
            <AIChatTab />
          </Tab.Panel>
        </Tab.Panels>
      </Tab.Group>
    </div>
  );
};

const GeneratePlanTab = ({ user }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [clients, setClients] = useState([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      goal: 'MUSCLE_GAIN',
      fitnessLevel: 'INTERMEDIATE',
      daysPerWeek: 4,
      duration: 8,
    },
  });

  useEffect(() => {
    const fetchClients = async () => {
      if (user?.role === 'TRAINER' || user?.role === 'ADMIN') {
        try {
          const response = await clientsApi.getAll({ limit: 100 });
          setClients(response.data.clients);
        } catch (error) {
          console.error('Failed to fetch clients:', error);
        }
      }
    };
    fetchClients();
  }, [user?.role]);

  const onSubmit = async (data) => {
    setIsGenerating(true);
    setGeneratedPlan(null);

    try {
      const response = await aiApi.generatePlan({
        goal: data.goal,
        fitnessLevel: data.fitnessLevel,
        daysPerWeek: parseInt(data.daysPerWeek),
        duration: parseInt(data.duration),
        equipment: data.equipment || undefined,
        restrictions: data.restrictions || undefined,
        clientId: data.clientId || undefined,
      });

      setGeneratedPlan(response.data.plan);
      toast.success('Training plan generated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to generate plan');
    } finally {
      setIsGenerating(false);
    }
  };

  const goals = [
    { value: 'MUSCLE_GAIN', label: 'Muscle Gain' },
    { value: 'FAT_LOSS', label: 'Fat Loss' },
    { value: 'STRENGTH', label: 'Strength' },
    { value: 'ENDURANCE', label: 'Endurance' },
    { value: 'GENERAL_FITNESS', label: 'General Fitness' },
  ];

  const fitnessLevels = [
    { value: 'BEGINNER', label: 'Beginner' },
    { value: 'INTERMEDIATE', label: 'Intermediate' },
    { value: 'ADVANCED', label: 'Advanced' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Form */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-primary-600/20 rounded-lg">
            <SparklesIcon className="h-6 w-6 text-primary-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Generate Training Plan</h2>
            <p className="text-sm text-secondary-400">Fill in the details below</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Training Goal *</label>
            <select
              className={`input ${errors.goal ? 'input-error' : ''}`}
              {...register('goal', { required: true })}
            >
              {goals.map((goal) => (
                <option key={goal.value} value={goal.value}>
                  {goal.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Fitness Level *</label>
            <select
              className={`input ${errors.fitnessLevel ? 'input-error' : ''}`}
              {...register('fitnessLevel', { required: true })}
            >
              {fitnessLevels.map((level) => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Days per Week *</label>
              <select
                className="input"
                {...register('daysPerWeek', { required: true })}
              >
                {[2, 3, 4, 5, 6].map((days) => (
                  <option key={days} value={days}>
                    {days} days
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Duration (weeks) *</label>
              <select
                className="input"
                {...register('duration', { required: true })}
              >
                {[4, 6, 8, 10, 12].map((weeks) => (
                  <option key={weeks} value={weeks}>
                    {weeks} weeks
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Available Equipment (Optional)</label>
            <input
              className="input"
              placeholder="e.g., dumbbells, barbell, bench, pull-up bar"
              {...register('equipment')}
            />
          </div>

          <div>
            <label className="label">Restrictions/Injuries (Optional)</label>
            <textarea
              className="input min-h-[80px]"
              placeholder="e.g., lower back issues, avoid overhead pressing"
              {...register('restrictions')}
            />
          </div>

          {clients.length > 0 && (
            <div>
              <label className="label">Assign to Client (Optional)</label>
              <select className="input" {...register('clientId')}>
                <option value="">Create for myself</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.firstName} {client.lastName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary w-full flex items-center justify-center gap-2"
            disabled={isGenerating}
          >
            {isGenerating ? (
              <>
                <ArrowPathIcon className="h-5 w-5 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <SparklesIcon className="h-5 w-5" />
                Generate Plan
              </>
            )}
          </button>
        </form>
      </div>

      {/* Generated Plan */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Generated Plan</h2>

        {isGenerating ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mb-4"></div>
            <p className="text-secondary-400">AI is crafting your perfect plan...</p>
          </div>
        ) : generatedPlan ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-green-400 mb-4">
              <CheckCircleIcon className="h-5 w-5" />
              <span>Plan created successfully!</span>
            </div>

            <div className="bg-secondary-700/50 rounded-lg p-4">
              <h3 className="font-semibold text-white text-lg mb-2">{generatedPlan.name}</h3>
              <p className="text-secondary-300 text-sm mb-4">{generatedPlan.description}</p>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-secondary-400">Duration:</span>
                  <span className="text-white ml-2">{generatedPlan.duration} weeks</span>
                </div>
                <div>
                  <span className="text-secondary-400">Goal:</span>
                  <span className="text-white ml-2 capitalize">
                    {generatedPlan.goal?.replace('_', ' ').toLowerCase()}
                  </span>
                </div>
              </div>
            </div>

            {generatedPlan.exercises && generatedPlan.exercises.length > 0 && (
              <div>
                <h4 className="font-medium text-white mb-2">Exercises ({generatedPlan.exercises.length})</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {generatedPlan.exercises.map((exercise, index) => (
                    <div
                      key={index}
                      className="bg-secondary-700/30 rounded-lg p-3 text-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-white font-medium">
                          {exercise.exercise?.name || exercise.exerciseName}
                        </span>
                        <span className="text-secondary-400">
                          Day {exercise.dayOfWeek}, Week {exercise.week}
                        </span>
                      </div>
                      <p className="text-secondary-400 mt-1">
                        {exercise.sets} sets x {exercise.reps} reps
                        {exercise.notes && ` - ${exercise.notes}`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Link
              to={`/training-plans/${generatedPlan.id}`}
              className="btn-primary w-full flex items-center justify-center gap-2 mt-4"
            >
              <ClipboardDocumentListIcon className="h-5 w-5" />
              View Full Plan
            </Link>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-secondary-400">
            <ClipboardDocumentListIcon className="h-16 w-16 mb-4" />
            <p className="text-center">
              Fill in the form and click "Generate Plan" to create a personalized training plan
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const AIChatTab = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await aiApi.chat(
        userMessage.content,
        messages.map((m) => ({ role: m.role, content: m.content }))
      );

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: response.data.response },
      ]);
    } catch (error) {
      toast.error('Failed to get AI response');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestedQuestions = [
    'What exercises are best for building chest muscles?',
    'How should I warm up before weight training?',
    'What is the ideal rest time between sets?',
    'How can I improve my squat form?',
  ];

  return (
    <div className="card h-[600px] flex flex-col">
      {/* Chat Header */}
      <div className="p-4 border-b border-secondary-700">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary-600/20 rounded-lg">
            <SparklesIcon className="h-6 w-6 text-primary-400" />
          </div>
          <div>
            <h2 className="font-semibold text-white">AI Fitness Coach</h2>
            <p className="text-sm text-secondary-400">Ask me anything about fitness and training</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <SparklesIcon className="h-12 w-12 text-secondary-600 mb-4" />
            <p className="text-secondary-400 text-center mb-6">
              Start a conversation with your AI fitness coach
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
              {suggestedQuestions.map((question) => (
                <button
                  key={question}
                  onClick={() => setInput(question)}
                  className="text-left p-3 rounded-lg bg-secondary-700/50 hover:bg-secondary-700 text-sm text-secondary-300 transition-colors"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-primary-600 text-white rounded-br-md'
                    : 'bg-secondary-700 text-white rounded-bl-md'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-2 pb-2 border-b border-secondary-600">
                    <SparklesIcon className="h-4 w-4 text-primary-400" />
                    <span className="text-xs text-primary-400 font-medium">AI Coach</span>
                  </div>
                )}
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-secondary-700 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-2 h-2 bg-primary-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-secondary-700">
        <div className="flex gap-2">
          <input
            type="text"
            className="input flex-1"
            placeholder="Ask about workouts, nutrition, form..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
          />
          <button
            type="submit"
            className="btn-primary px-4"
            disabled={!input.trim() || isLoading}
          >
            <PaperAirplaneIcon className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default AITrainer;
