'use client';
export default function PublicCardError({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6">
      <p role="alert">Could not load this card.</p>
      <button className="rounded-lg border px-4 py-2" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
