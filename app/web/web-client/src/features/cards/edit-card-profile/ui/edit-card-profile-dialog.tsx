'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { type Card, updateCardProfile } from '@/entities/card';
import { ApiError } from '@/shared/api';
import { Button, Input, Modal, Textarea } from '@/shared/ui';

export type EditCardProfileDialogProps = {
  open: boolean;
  card: Card;
  initialFocus: 'title' | 'subtitle';
  onClose: () => void;
  onAfterClose?: () => void;
  onSaved: (card: Card) => void;
};

export function EditCardProfileDialog({
  open,
  card,
  initialFocus,
  onClose,
  onAfterClose,
  onSaved,
}: EditCardProfileDialogProps) {
  const id = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const subtitleRef = useRef<HTMLTextAreaElement>(null);
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (open)
      (initialFocus === 'title'
        ? titleRef.current
        : subtitleRef.current
      )?.focus();
  }, [open, initialFocus]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      onAfterClose={onAfterClose}
      closeDisabled={saving}
      title="Edit card profile"
      footer={
        <>
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={id} loading={saving}>
            Save
          </Button>
        </>
      }
    >
      <form
        id={id}
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy.current) return;
          const form = new FormData(event.currentTarget);
          const title = String(form.get('title') ?? '').trim();
          const subtitle = String(form.get('subtitle') ?? '').trim();
          if (title.length > 80 || subtitle.length > 200) {
            setError(
              'Title must be at most 80 characters and subtitle at most 200 characters.',
            );
            return;
          }
          busy.current = true;
          setSaving(true);
          setError(undefined);
          try {
            const updated = await updateCardProfile(card.id, {
              title,
              subtitle,
            });
            onSaved(updated);
            onClose();
          } catch (error) {
            setError(
              error instanceof ApiError
                ? error.message
                : 'Failed to save the card profile.',
            );
          } finally {
            busy.current = false;
            setSaving(false);
          }
        }}
      >
        <fieldset disabled={saving} className="space-y-4">
          <div>
            <label
              htmlFor={`${id}-title`}
              className="mb-2 block text-sm font-medium"
            >
              Title
            </label>
            <Input
              ref={titleRef}
              id={`${id}-title`}
              name="title"
              maxLength={80}
              defaultValue={card.title ?? ''}
            />
          </div>
          <div>
            <label
              htmlFor={`${id}-subtitle`}
              className="mb-2 block text-sm font-medium"
            >
              Subtitle
            </label>
            <Textarea
              ref={subtitleRef}
              id={`${id}-subtitle`}
              name="subtitle"
              maxLength={200}
              defaultValue={card.subtitle ?? ''}
            />
          </div>
        </fieldset>
        {error ? (
          <p
            role="alert"
            className="mt-4 text-sm text-[var(--field-error-text)]"
          >
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
