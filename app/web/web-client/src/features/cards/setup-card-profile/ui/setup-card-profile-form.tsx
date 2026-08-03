'use client';

import { type FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

import { updateCardAvatar, updateCardProfile } from '@/entities/card';
import { ApiError } from '@/shared/api';

import { CardAvatarPicker } from '../../change-card-avatar';

type SetupCardProfileFormProps = {
  cardId: string;
};

export function SetupCardProfileForm({ cardId }: SetupCardProfileFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [avatar, setAvatar] = useState<File>();
  const [error, setError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    setError(undefined);
    setIsSubmitting(true);

    try {
      await updateCardProfile(cardId, {
        title: title.trim(),
        subtitle: subtitle.trim(),
      });

      if (avatar) {
        try {
          await updateCardAvatar(cardId, avatar);
        } catch (uploadError: unknown) {
          setError(
            uploadError instanceof ApiError
              ? `Profile saved, but image upload failed: ${uploadError.message}`
              : 'Profile saved, but the image could not be uploaded.',
          );

          return;
        }
      }

      router.replace(`/cards/${cardId}`);
    } catch (requestError: unknown) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'Failed to save the card profile.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSkip(): void {
    router.replace(`/cards/${cardId}`);
  }

  return (
    <form
      className="w-full max-w-md"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <CardAvatarPicker
        value={avatar}
        disabled={isSubmitting}
        onChange={setAvatar}
        onError={setError}
      />

      <div className="mt-6">
        <label
          htmlFor="card-title"
          className="mb-2 block text-sm font-medium text-[var(--label-text)]"
        >
          Title
        </label>

        <input
          id="card-title"
          name="title"
          type="text"
          value={title}
          disabled={isSubmitting}
          placeholder="Ivan Ivanov"
          className={[
            'h-11 w-full rounded-lg border px-3',
            'border-[var(--input-border)] bg-[var(--input-background)]',
            'text-[var(--input-text)] transition outline-none',
            'placeholder:text-[var(--input-placeholder)]',
            'focus:border-[var(--input-border-focus)]',
            'disabled:cursor-not-allowed disabled:opacity-60',
          ].join(' ')}
          onChange={(event) => {
            setTitle(event.target.value);

            if (error) {
              setError(undefined);
            }
          }}
        />
      </div>

      <div className="mt-4">
        <label
          htmlFor="card-subtitle"
          className="mb-2 block text-sm font-medium text-[var(--label-text)]"
        >
          Subtitle
        </label>

        <input
          id="card-subtitle"
          name="subtitle"
          type="text"
          value={subtitle}
          disabled={isSubmitting}
          placeholder="Designer and developer"
          className={[
            'h-11 w-full rounded-lg border px-3',
            'border-[var(--input-border)] bg-[var(--input-background)]',
            'text-[var(--input-text)] transition outline-none',
            'placeholder:text-[var(--input-placeholder)]',
            'focus:border-[var(--input-border-focus)]',
            'disabled:cursor-not-allowed disabled:opacity-60',
          ].join(' ')}
          onChange={(event) => {
            setSubtitle(event.target.value);

            if (error) {
              setError(undefined);
            }
          }}
        />
      </div>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-[var(--field-error-text)]">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className={[
          'mt-6 h-11 w-full rounded-lg px-4',
          'bg-[var(--button-primary-background)]',
          'text-sm font-medium text-[var(--button-primary-text)]',
          'transition hover:bg-[var(--button-primary-background-hover)]',
          'disabled:cursor-not-allowed disabled:opacity-60',
        ].join(' ')}
      >
        {isSubmitting ? 'Saving…' : 'Finish setup'}
      </button>

      <button
        type="button"
        disabled={isSubmitting}
        className={[
          'mt-3 h-11 w-full rounded-lg px-4',
          'text-sm font-medium text-[var(--button-link-text)]',
          'transition hover:bg-[var(--button-secondary-background-hover)]',
          'disabled:cursor-not-allowed disabled:opacity-60',
        ].join(' ')}
        onClick={handleSkip}
      >
        Skip for now
      </button>
    </form>
  );
}
