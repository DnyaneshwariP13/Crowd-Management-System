import { create } from 'zustand';
import { queryClient } from '@/lib/queryClient';

export type SessionEndReason = 'logout' | 'expired' | null;

type LogoutCleanupHook = () => void;
const logoutCleanupHooks = new Set<LogoutCleanupHook>();

/**
 * Allows real-time (Socket.IO) or other subsystems to register cleanup
 * callbacks invoked synchronously on logout or 401 session expiration.
 */
export function registerLogoutCleanup(hook: LogoutCleanupHook): () => void {
  logoutCleanupHooks.add(hook);
  return () => {
    logoutCleanupHooks.delete(hook);
  };
}

interface AuthState {
  /**
   * In-memory Bearer JWT only (never persisted to localStorage).
   * Browser refresh clears this state and requires re-authentication
   * because no backend refresh-token or cookie-session endpoint is verified.
   */
  token: string | null;
  isInitialized: boolean;
  sessionEndReason: SessionEndReason;
  setSession: (token: string) => void;
  clearSession: (reason?: SessionEndReason) => void;
  markInitialized: () => void;
  clearSessionEndReason: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  isInitialized: true,
  sessionEndReason: null,

  setSession: (token) =>
    set({
      token,
      isInitialized: true,
      sessionEndReason: null,
    }),

  clearSession: (reason = 'logout') => {
    for (const hook of logoutCleanupHooks) {
      try {
        hook();
      } catch {
        // Ignore cleanup hook errors so logout always completes
      }
    }
    queryClient.clear();
    set({
      token: null,
      isInitialized: true,
      sessionEndReason: reason,
    });
  },

  markInitialized: () => set({ isInitialized: true }),

  clearSessionEndReason: () => set({ sessionEndReason: null }),
}));
