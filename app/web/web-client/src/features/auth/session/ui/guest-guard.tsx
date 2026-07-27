'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { useAuth } from '../model/auth-context';

type GuestGuardProps = {
  children: React.ReactNode;
};

export function GuestGuard({ children }: GuestGuardProps) {
  const router = useRouter();
  const { isAuthenticated, isInitializing } = useAuth();

  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      router.replace('/cards');
    }
  }, [isAuthenticated, isInitializing, router]);

  if (isInitializing) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-zinc-600">Loading session...</p>
      </main>
    );
  }

  if (isAuthenticated) {
    return null;
  }

  return children;
}
