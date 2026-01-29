import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '../services/api';
import { initSocket, disconnectSocket } from '../services/socket';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,

      setUser: (user) => set({ user, isAuthenticated: !!user }),

      login: async (email, password) => {
        const response = await authApi.login({ email, password });
        const { user, accessToken, refreshToken } = response.data;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);

        initSocket(accessToken);

        set({ user, isAuthenticated: true });
        return user;
      },

      register: async (data) => {
        const response = await authApi.register(data);
        const { user, accessToken, refreshToken } = response.data;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);

        initSocket(accessToken);

        set({ user, isAuthenticated: true });
        return user;
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          // Ignore errors
        }

        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        disconnectSocket();

        set({ user: null, isAuthenticated: false });
      },

      checkAuth: async () => {
        const token = localStorage.getItem('accessToken');

        if (!token) {
          set({ isLoading: false, isAuthenticated: false });
          return;
        }

        try {
          const response = await authApi.getProfile();
          const user = response.data;

          initSocket(token);

          set({ user, isAuthenticated: true, isLoading: false });
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          set({ user: null, isAuthenticated: false, isLoading: false });
        }
      },

      updateProfile: async (data) => {
        const response = await authApi.updateProfile(data);
        const updatedUser = response.data;

        set((state) => ({
          user: { ...state.user, ...updatedUser },
        }));

        return updatedUser;
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);

export default useAuthStore;
