import type { Metadata } from 'next';

import { CreateCardForm } from '@/features/cards/create-card';

export const metadata: Metadata = {
  title: 'Create card',
};

export default function NewCardPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <section className="w-full max-w-md">
        <h1 className="text-center text-3xl font-semibold text-[var(--text-primary)]">
          Create your first card
        </h1>

        <p className="mt-2 text-center text-sm text-[var(--text-secondary)]">
          Give the card a name. You can change it later.
        </p>

        <div className="mt-8">
          <CreateCardForm />
        </div>
      </section>
    </main>
  );
}
