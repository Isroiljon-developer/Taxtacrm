import { create } from 'zustand';
import { authApi } from '@/api/client';

interface User {
  id: string;
  username: string;
  name: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  checkAuth: () => void;
}

const STORAGE_KEY = 'taxta_auth';

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (username: string, password: string) => {
    set({ isLoading: true, error: null });

    try {
      if (!username || !password) {
        set({ isLoading: false, error: "username va parol kiritilishi shart" });
        return false;
      }

      const data = await authApi.login(username, password);

      const user: User = {
        id: data.user?.id || crypto.randomUUID(),
        username: data.user?.username || username,
        name: data.user?.name || 'User',
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      set({ user, isAuthenticated: true, isLoading: false, error: null });
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      set({ isLoading: false, error: errorMessage });
      return false;
    }
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null, isAuthenticated: false, error: null });
  },

  checkAuth: () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const user = JSON.parse(stored) as User;
        set({ user, isAuthenticated: true });
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  },
}));
