'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Pencil } from 'lucide-react';

import { CardQr } from '@/features/cards/share-card/ui/card-qr';
import { type Card, getCard } from '@/entities/card';
import { publicCardUrl } from '@/entities/card/lib/public-card-url';
import { ApiError } from '@/shared/api';
import { Button } from '@/shared/ui';

export default function CardQrPage() {
  const { cardId } = useParams<{ cardId: string }>();
  return <QrPage key={cardId} cardId={cardId} />;
}
function QrPage({ cardId }: { cardId: string }) {
  const [result, setResult] = useState<{ card: Card; url: string }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    getCard(cardId)
      .then((card) => {
        const url = publicCardUrl(
          card.publicId,
          window.location.origin,
          process.env.NEXT_PUBLIC_SITE_URL,
        );
        if (!cancelled) setResult({ card, url });
      })
      .catch((error: unknown) => {
        if (!cancelled)
          setError(
            error instanceof ApiError && [403, 404].includes(error.status)
              ? 'This card is not available.'
              : 'Could not load the QR code. Please try again.',
          );
      });
    return () => {
      cancelled = true;
    };
  }, [cardId, attempt]);
  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col px-6 py-8 text-center">
      <div className="my-auto w-full">
        <Button asChild variant="link" className="text-sm">
          <Link href={`/cards/${cardId}`}>
            <Pencil className="size-4" aria-hidden="true" />
            Edit card
          </Link>
        </Button>
        {error ? (
          <div>
            <p role="alert">{error}</p>
            <Button
              className="mt-4"
              onClick={() => {
                setError(undefined);
                setAttempt((value) => value + 1);
              }}
            >
              Retry
            </Button>
          </div>
        ) : result ? (
          <CardQr name={result.card.name} url={result.url} />
        ) : (
          <p role="status">Loading QR code…</p>
        )}
      </div>
    </main>
  );
}
