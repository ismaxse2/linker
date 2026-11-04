'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Settings, Trash2 } from 'lucide-react';

import { type Card, deleteCard, renameCard } from '@/entities/card';
import { ApiError } from '@/shared/api';
import { Button, DropdownMenu, Input, Modal } from '@/shared/ui';

export function CardActions({
  card,
  disabled,
  onRenamed,
  onOpenChange,
}: {
  card: Card;
  disabled?: boolean;
  onRenamed: (card: Card) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'rename' | 'delete'>();
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => {
    if (open && mode === 'rename') input.current?.focus();
  }, [open, mode, version]);

  function show(next: 'rename' | 'delete') {
    if (disabled) return;
    setError(undefined);
    setVersion((value) => value + 1);
    setMode(next);
    setOpen(true);
    onOpenChange?.(true);
  }
  async function submit(name?: string) {
    if (busy.current) return;
    if (mode === 'rename' && (!name || name.length > 50)) {
      setError('Enter a name between 1 and 50 characters.');
      return;
    }
    busy.current = true;
    setSaving(true);
    setError(undefined);
    try {
      if (mode === 'rename') {
        onRenamed(await renameCard(card.id, { name: name! }));
        setOpen(false);
      } else {
        await deleteCard(card.id);
        router.replace('/cards');
      }
    } catch (error) {
      setError(
        error instanceof ApiError
          ? error.message
          : `Failed to ${mode === 'rename' ? 'rename' : 'delete'} the card.`,
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return (
    <>
      <DropdownMenu
        label="Card actions"
        trigger={<Settings className="size-5" aria-hidden="true" />}
        disabled={disabled || open || saving}
        items={[
          {
            id: 'rename',
            label: 'Rename',
            icon: <Pencil className="size-4" />,
            onSelect: () => show('rename'),
          },
          {
            id: 'delete',
            label: 'Delete',
            icon: <Trash2 className="size-4" />,
            destructive: true,
            onSelect: () => show('delete'),
          },
        ]}
      />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        onAfterClose={() => {
          setMode(undefined);
          onOpenChange?.(false);
        }}
        closeDisabled={saving}
        title={mode === 'rename' ? 'Rename card' : 'Delete card'}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            {mode === 'rename' ? (
              <Button type="submit" form={id} loading={saving}>
                Save
              </Button>
            ) : (
              <Button
                className="bg-[var(--text-error)] hover:bg-red-700"
                loading={saving}
                onClick={() => void submit()}
              >
                Delete card
              </Button>
            )}
          </>
        }
      >
        {mode === 'rename' ? (
          <form
            key={version}
            id={id}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void submit(
                String(
                  new FormData(event.currentTarget).get('name') ?? '',
                ).trim(),
              );
            }}
          >
            <label
              htmlFor={`${id}-name`}
              className="mb-2 block text-sm font-medium"
            >
              Name
            </label>
            <Input
              ref={input}
              id={`${id}-name`}
              name="name"
              maxLength={50}
              required
              defaultValue={card.name}
              disabled={saving}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${id}-error` : undefined}
            />
          </form>
        ) : (
          <p className="text-sm break-words text-[var(--text-secondary)]">
            Delete “{card.name}”? This will permanently delete the card and its
            contents.
          </p>
        )}
        {error ? (
          <p
            id={`${id}-error`}
            role="alert"
            className="mt-4 text-sm text-[var(--text-error)]"
          >
            {error}
          </p>
        ) : null}
      </Modal>
    </>
  );
}
