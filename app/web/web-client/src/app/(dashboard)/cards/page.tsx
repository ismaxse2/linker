'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/features/auth/session';
import { getCards } from '@/entities/card';
import { getLastOpenedCard } from '@/entities/card/lib/last-opened-card';
import { ApiError } from '@/shared/api';

export default function CardsPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!user) {
      return;
    }

    let isCancelled = false;

    async function redirectToCard() {
      try {
        const cards = await getCards();

        if (isCancelled) {
          return;
        }

        if (cards.length === 0) {
          router.replace('/cards/new');
          return;
        }

        router.replace(`/cards/${getLastOpenedCard(user!.id, cards)}`);
      } catch (requestError: unknown) {
        if (isCancelled) {
          return;
        }

        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'Failed to load cards.',
        );
      }
    }

    void redirectToCard();

    return () => {
      isCancelled = true;
    };
  }, [router, user]);

  if (error) {
    return (
      <main className="flex min-h-full items-center justify-center px-6">
        <section className="text-center">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Could not open your cards
          </h1>

          <p className="mt-2 text-sm text-[var(--text-error)]">{error}</p>

          <button
            type="button"
            className="mt-6 rounded-lg border border-[var(--button-secondary-border)] px-4 py-2 text-sm font-medium text-[var(--button-secondary-text)] transition hover:bg-[var(--button-secondary-background-hover)]"
            onClick={() => {
              window.location.reload();
            }}
          >
            Try again
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-full items-center justify-center">
      <p className="text-sm text-[var(--text-muted)]">Loading cards…</p>
    </main>
  );
}
