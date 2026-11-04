import Image from 'next/image';

import { CardBlockPreview } from '@/entities/card-block';

import type { PublicCard } from '../model/public-card.types';
export function PublicCardView({ card }: { card: PublicCard }) {
  return (
    <article className="mx-auto w-full max-w-[400px] rounded-xl bg-white p-6 shadow-sm">
      <header className="text-center">
        {card.avatarUrl ? (
          <Image
            src={card.avatarUrl}
            width={128}
            height={128}
            unoptimized
            alt={card.title ? `${card.title} avatar` : 'Card avatar'}
            className="mx-auto size-32 rounded-full object-cover"
          />
        ) : null}
        <h1
          className={
            card.title ? 'mt-4 text-xl font-semibold break-words' : 'sr-only'
          }
        >
          {card.title || card.name}
        </h1>
        {card.subtitle ? (
          <p className="mt-2 text-sm break-words whitespace-pre-wrap text-[var(--text-secondary)]">
            {card.subtitle}
          </p>
        ) : null}
      </header>
      <div className="mt-6 space-y-3">
        {[...card.blocks]
          .sort((a, b) => a.position - b.position)
          .map((block, index) => (
            <CardBlockPreview key={index} block={block} interactive />
          ))}
      </div>
    </article>
  );
}
