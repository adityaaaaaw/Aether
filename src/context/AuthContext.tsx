import React, { useCallback, useEffect, useState } from 'react';
import { setAuthHeadersState } from '../services/authTokenStore';
import {
  isFirebaseAuthConfigured,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeToIdToken,
  type OperatorProfile,
} from '../services/firebaseAuth';
import { AuthContext } from './useAuth';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<OperatorProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loading, setLoading] = useState(isFirebaseAuthConfigured);
  const [error, setError] = useState<string | null>(null);

  const evaluatorDemoAllowed =
    import.meta.env.MODE !== 'production' ||
    import.meta.env.VITE_ALLOW_EVALUATOR_DEMO === 'true';

  useEffect(() => {
    const unsubscribe = subscribeToIdToken((profile, idToken) => {
      setUser(profile);
      if (profile && idToken) {
        setIsDemoMode(false);
        setAuthHeadersState(idToken, false);
      } else {
        setAuthHeadersState(null, false);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setError(null);
    setLoading(true);
    try {
      const { profile, idToken } = await signInWithGooglePopup();
      setUser(profile);
      setIsDemoMode(false);
      setAuthHeadersState(idToken, false);
      return true;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const enterDemoMode = useCallback(() => {
    if (!evaluatorDemoAllowed) {
      setError('Evaluator demo mode is disabled in production.');
      return;
    }
    setError(null);
    setUser(null);
    setIsDemoMode(true);
    setAuthHeadersState(null, true);
  }, [evaluatorDemoAllowed]);

  const logout = useCallback(async () => {
    setError(null);
    setIsDemoMode(false);
    setAuthHeadersState(null, false);
    if (user) {
      await signOutFirebase();
    }
    setUser(null);
  }, [user]);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isDemoMode,
        isAuthenticated: Boolean(user || isDemoMode),
        firebaseConfigured: isFirebaseAuthConfigured,
        evaluatorDemoAllowed,
        loading,
        error,
        signInWithGoogle,
        enterDemoMode,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
