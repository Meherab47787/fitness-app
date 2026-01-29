const LoadingScreen = () => {
  return (
    <div className="min-h-screen bg-secondary-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-secondary-400">Loading...</p>
      </div>
    </div>
  );
};

export default LoadingScreen;
