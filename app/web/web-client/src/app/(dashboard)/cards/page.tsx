'use client';

import { useRouter } from 'next/navigation';

import { useAuth } from '@/features/auth/session';

export default function CardsPage() {
  const router = useRouter();
  const { user, logout } = useAuth();

  async function handleLogout(): Promise<void> {
    await logout();
    router.replace('/login');
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Your cards</h1>

          <p className="mt-2 text-sm text-zinc-600">{user?.email}</p>
        </div>

        <button
          type="button"
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100"
          onClick={() => void handleLogout()}
        >
          Sign out
        </button>
      </header>
    </main>
  );
}
