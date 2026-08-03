'use client';

import { type FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

import { createCard } from '@/entities/card';
import { ApiError } from '@/shared/api';

export function CreateCardForm() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [error, setError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedName = name.trim();

    if (!normalizedName) {
      setError('Enter a card name.');
      return;
    }

    setError(undefined);
    setIsSubmitting(true);

    try {
      const card = await createCard({
        name: normalizedName,
      });

      router.replace(`/cards/${card.id}/setup`);
    } catch (requestError: unknown) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'Failed to create the card.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="w-full max-w-md" onSubmit={handleSubmit}>
      <div>
        <label
          htmlFor="card-name"
          className="mb-2 block text-sm font-medium text-[var(--label-text)]"
        >
          Card name
        </label>

        <input
          id="card-name"
          name="name"
          type="text"
          value={name}
          maxLength={50}
          disabled={isSubmitting}
          aria-invalid={Boolean(error)}
          placeholder="My business card"
          className="h-11 w-full rounded-lg border border-[var(--input-border)] bg-[var(--input-background)] px-3 text-[var(--input-text)] transition outline-none placeholder:text-[var(--input-placeholder)] focus:border-[var(--input-border-focus)] disabled:cursor-not-allowed disabled:opacity-60"
          onChange={(event) => {
            setName(event.target.value);

            if (error) {
              setError(undefined);
            }
          }}
        />
      </div>

      {error ? (
        <p className="mt-2 text-sm text-[var(--field-error-text)]">{error}</p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-6 h-11 w-full rounded-lg bg-[var(--button-primary-background)] px-4 text-sm font-medium text-[var(--button-primary-text)] transition hover:bg-[var(--button-primary-background-hover)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Creating…' : 'Create card'}
      </button>
    </form>
  );
}
