import { notFound } from 'next/navigation';

import type { PublicCard } from '@/entities/card/model/public-card.types';
import { PublicCardView } from '@/entities/card/ui/public-card-view';
import { env } from '@/shared/config/env';

export default async function PublicCardPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const response = await fetch(
    `${env.apiUrl}/cards/public/${encodeURIComponent(publicId)}`,
    { credentials: 'omit', cache: 'no-store' },
  );
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error('Failed to load public card');
  const card = (await response.json()) as PublicCard;
  return (
    <main className="min-h-dvh bg-[var(--background-secondary)] px-4 py-8">
      <PublicCardView card={card} />
    </main>
  );
}
