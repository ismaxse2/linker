'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type { User } from '@/entities/user';
import {
  ApiError,
  getAccessToken,
  getSessionGeneration,
  invalidateSession,
  setAccessToken,
  subscribeSessionInvalidation,
} from '@/shared/api';

import {
  getCurrentUser,
  logout as logoutRequest,
  refreshSession,
} from '../api/session';

import { AuthContext, type AuthContextValue } from './auth-context';

type AuthProviderProps = {
  children: React.ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState(false);
  const [initializationAttempt, setInitializationAttempt] = useState(0);

  const clearSession = useCallback(() => {
    invalidateSession();
    setUser(null);
  }, []);

  const reloadUser = useCallback(async () => {
    const generation = getSessionGeneration();
    const currentUser = await getCurrentUser();
    if (getSessionGeneration() === generation) setUser(currentUser);
  }, []);

  const setSession = useCallback(async (token: string) => {
    setAccessToken(token);
    const generation = getSessionGeneration();

    try {
      const currentUser = await getCurrentUser();

      if (getSessionGeneration() === generation) {
        setUser(currentUser);
        setIsInitializing(false);
        setInitializationError(false);
      }
    } catch (error) {
      if (
        getSessionGeneration() === generation &&
        error instanceof ApiError &&
        error.status === 401
      )
        invalidateSession();

      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    clearSession();
    await logoutRequest();
  }, [clearSession]);

  useEffect(() => subscribeSessionInvalidation(() => setUser(null)), []);

  useEffect(() => {
    let isActive = true;
    const controller = new AbortController();
    const generation = getSessionGeneration();
    async function initializeSession() {
      try {
        await refreshSession(controller.signal);
        if (!isActive || getSessionGeneration() !== generation) return;
        const currentUser = await getCurrentUser();
        if (isActive && getSessionGeneration() === generation) {
          setUser(currentUser);
          setIsInitializing(false);
          setInitializationError(false);
        }
      } catch (error) {
        if (!isActive) return;
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          // Refresh invalidation changes the generation; a newer login must win.
          if (!getAccessToken()) {
            setIsInitializing(false);
          }
        } else if (!(
          error instanceof DOMException && error.name === 'AbortError'
        )) {
          if (getSessionGeneration() === generation) {
            console.error('Failed to restore session', error);
            setInitializationError(true);
          }
        }
      }
    }
    void initializeSession();
    return () => {
      isActive = false;
      controller.abort();
    };
  }, [initializationAttempt]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isInitializing,
      setSession,
      clearSession,
      logout,
      reloadUser,
    }),
    [clearSession, isInitializing, logout, reloadUser, setSession, user],
  );

  return (
    <AuthContext.Provider value={value}>
      {initializationError && isInitializing ? (
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
          <p role="alert">
            Could not restore your session. Check your connection and try again.
          </p>
          <button
            type="button"
            className="rounded-lg border border-zinc-300 px-4 py-2"
            onClick={() => {
              setInitializationError(false);
              setInitializationAttempt((attempt) => attempt + 1);
            }}
          >
            Retry
          </button>
        </main>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}
