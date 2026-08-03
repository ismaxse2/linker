'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { useAuth } from '@/features/auth/session';
import { type Card, getCard } from '@/entities/card';
import { ApiError } from '@/shared/api';

export default function CardPage() {
  const router = useRouter();
  const params = useParams<{ cardId: string }>();
  const { user, logout } = useAuth();

  const [card, setCard] = useState<Card>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!user || !params.cardId) {
      return;
    }

    let isCancelled = false;

    async function loadCard() {
      try {
        const loadedCard = await getCard(params.cardId);

        if (!isCancelled) {
          setCard(loadedCard);
        }
      } catch (requestError: unknown) {
        if (isCancelled) {
          return;
        }

        if (
          requestError instanceof ApiError &&
          (requestError.status === 403 || requestError.status === 404)
        ) {
          setError('This card does not exist or is not available to you.');
          return;
        }

        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'Failed to load the card.',
        );
      }
    }

    void loadCard();

    return () => {
      isCancelled = true;
    };
  }, [params.cardId, user]);

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <section className="text-center">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Card not found
          </h1>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">{error}</p>

          <button
            type="button"
            className="mt-6 rounded-lg bg-[var(--button-primary-background)] px-4 py-2 text-sm font-medium text-[var(--button-primary-text)] transition hover:bg-[var(--button-primary-background-hover)]"
            onClick={() => {
              router.replace('/cards');
            }}
          >
            Open my cards
          </button>
        </section>
      </main>
    );
  }

  if (!card) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-[var(--text-muted)]">Loading card…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-10">
      <header className="flex items-center justify-between border-b border-zinc-200 pb-6">
        <div>
          <p className="text-sm text-[var(--text-secondary)]">{user?.email}</p>

          <h1 className="mt-1 text-2xl font-semibold text-[var(--text-primary)]">
            {card.name}
          </h1>
        </div>

        <button
          type="button"
          className="rounded-lg border border-[var(--button-secondary-border)] px-4 py-2 text-sm font-medium text-[var(--button-secondary-text)] transition hover:bg-[var(--button-secondary-background-hover)]"
          onClick={() => void handleLogout()}
        >
          Sign out
        </button>
      </header>

      <section className="py-10">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Card editor
        </h2>

        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          The editor will be added here.
        </p>
      </section>
    </main>
  );
}
