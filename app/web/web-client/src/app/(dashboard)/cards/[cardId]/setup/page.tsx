import type { Metadata } from 'next';

import { SetupCardProfileForm } from '@/features/cards/setup-card-profile';

export const metadata: Metadata = {
  title: 'Set up card',
};

type SetupCardPageProps = {
  params: Promise<{
    cardId: string;
  }>;
};

export default async function SetupCardPage({ params }: SetupCardPageProps) {
  const { cardId } = await params;

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <section className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            Set up your profile
          </h1>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Add the information visitors will see on your card. You can change
            it later.
          </p>
        </div>

        <SetupCardProfileForm cardId={cardId} />
      </section>
    </main>
  );
}
