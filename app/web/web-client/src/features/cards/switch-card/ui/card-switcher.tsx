'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { type Card, getCards } from '@/entities/card';
import { Button, Select } from '@/shared/ui';

export function CardSwitcher({
  card,
  disabled = false,
}: {
  card: Card;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getCards()
      .then((result) => {
        if (!cancelled) setCards(result);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const available = cards.some((item) => item.id === card.id)
    ? cards
    : [card, ...cards];
  return (
    <Select
      variant="ghost"
      aria-label="Choose card"
      className="w-auto max-w-full font-semibold [&>span]:max-w-[32ch]"
      value={card.id}
      options={available.map((item) => ({
        value: item.id,
        label: item.id === card.id ? card.name : item.name,
      }))}
      disabled={disabled}
      onValueChange={(id) => {
        if (!disabled && id !== card.id) router.push(`/cards/${id}`);
      }}
      action={{
        label: 'Create card',
        onClick: () => {
          if (!disabled) router.push('/cards/new');
        },
      }}
      dropdownStatus={
        loading ? (
          <p role="status">Loading cards…</p>
        ) : error ? (
          <div>
            <p role="alert">Failed to load cards.</p>
            <Button
              variant="ghost"
              onClick={() => {
                setLoading(true);
                setError(false);
                setReload((value) => value + 1);
              }}
            >
              Retry
            </Button>
          </div>
        ) : undefined
      }
    />
  );
}
