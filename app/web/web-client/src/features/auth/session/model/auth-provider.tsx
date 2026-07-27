'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type { User } from '@/entities/user';
import { ApiError, setAccessToken } from '@/shared/api';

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

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  const setSession = useCallback(async (token: string) => {
    setAccessToken(token);

    try {
      const currentUser = await getCurrentUser();

      setUser(currentUser);
    } catch (error) {
      setAccessToken(null);
      setUser(null);

      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  useEffect(() => {
    let isActive = true;

    async function initializeSession() {
      try {
        const response = await refreshSession();

        setAccessToken(response.accessToken);

        const currentUser = await getCurrentUser();

        if (isActive) {
          setUser(currentUser);
        }
      } catch (error) {
        if (
          !(error instanceof ApiError) ||
          (error.status !== 401 && error.status !== 403)
        ) {
          console.error('Failed to restore session', error);
        }

        setAccessToken(null);

        if (isActive) {
          setUser(null);
        }
      } finally {
        if (isActive) {
          setIsInitializing(false);
        }
      }
    }

    void initializeSession();

    return () => {
      isActive = false;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isInitializing,
      setSession,
      clearSession,
      logout,
    }),
    [clearSession, isInitializing, logout, setSession, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
