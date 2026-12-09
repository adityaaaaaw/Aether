import { createContext, useContext } from 'react';
import type { OperatorProfile } from '../services/firebaseAuth';

export interface AuthContextValue {
  user: OperatorProfile | null;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  firebaseConfigured: boolean;
  evaluatorDemoAllowed: boolean;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<boolean>;
  enterDemoMode: () => void;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
