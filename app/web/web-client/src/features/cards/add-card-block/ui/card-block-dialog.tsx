'use client';

import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';

import type {
  CardBlock,
  CardBlockType,
  CreateCardBlockRequest,
} from '@/entities/card-block';
import { ApiError } from '@/shared/api';
import { Button, Input, Modal, Select, Textarea } from '@/shared/ui';

import { parseBlockForm } from '../lib/block-form';

export type CardBlockDialogProps = {
  open: boolean;
  type: CardBlockType;
  block?: CardBlock;
  onClose: () => void;
  onAfterClose?: () => void;
  onSave: (data: CreateCardBlockRequest) => Promise<void>;
  onDelete?: () => Promise<void>;
};

export function CardBlockDialog({
  open,
  type,
  block,
  onClose,
  onAfterClose,
  onSave,
  onDelete,
}: CardBlockDialogProps) {
  const id = useId();
  const busy = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [buttonType, setButtonType] = useState<string>(
    block?.type === 'BUTTON' ? block.data.buttonType : 'URL',
  );
  const [dividerVariant, setDividerVariant] = useState<string>(
    block?.type === 'DIVIDER' ? block.data.variant : 'LINE',
  );
  const initialData: Record<string, string | undefined> = block?.data ?? {};

  useEffect(() => {
    if (open) {
      formRef.current
        ?.querySelector<HTMLElement>(
          'input:not([type=hidden]), textarea, [role=combobox]',
        )
        ?.focus();
    }
  }, [open]);

  function field(name: string, label: string, control: ReactNode) {
    return (
      <div>
        <label
          htmlFor={`${id}-${name}`}
          className="mb-2 block text-sm font-medium"
        >
          {label}
        </label>
        {control}
        {errors[name] ? (
          <p
            id={`${id}-${name}-error`}
            role="alert"
            className="mt-1 text-sm text-[var(--field-error-text)]"
          >
            {errors[name]}
          </p>
        ) : null}
      </div>
    );
  }
  function input(
    name: string,
    label: string,
    maxLength: number,
    required = false,
    multiline = false,
  ) {
    const props = {
      id: `${id}-${name}`,
      name,
      defaultValue: initialData[name] ?? '',
      maxLength,
      required,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `${id}-${name}-error` : undefined,
    };
    return field(
      name,
      label,
      multiline ? <Textarea {...props} rows={4} /> : <Input {...props} />,
    );
  }
  function select(
    name: string,
    label: string,
    options: [string, string][],
    value?: string,
    onChange?: (value: string) => void,
  ) {
    return field(
      name,
      label,
      <Select
        id={`${id}-${name}`}
        name={name}
        value={value}
        defaultValue={value === undefined ? initialData[name] : undefined}
        onValueChange={onChange}
        options={options.map(([value, label]) => ({ value, label }))}
      />,
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      onAfterClose={onAfterClose}
      closeDisabled={saving || deleting}
      title={`${block ? 'Edit' : 'Add'} ${type.toLowerCase()} block`}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          {block ? (
            <Button
              variant="ghost"
              aria-label="Delete block"
              title="Delete block"
              className="size-10 shrink-0 gap-0 p-0 text-[var(--text-error)]"
              disabled={saving || deleting || !onDelete}
              loading={deleting}
              onClick={async () => {
                if (busy.current || !onDelete) return;
                busy.current = true;
                setDeleting(true);
                setError(undefined);
                try {
                  await onDelete();
                  onClose();
                } catch (error) {
                  setError(
                    error instanceof ApiError
                      ? error.message
                      : 'Failed to delete the block.',
                  );
                } finally {
                  busy.current = false;
                  setDeleting(false);
                }
              }}
            >
              {deleting ? null : (
                <Trash2 className="size-5" aria-hidden="true" />
              )}
            </Button>
          ) : (
            <Button variant="secondary" disabled={saving} onClick={onClose}>
              Cancel
            </Button>
          )}
          <Button type="submit" form={id} loading={saving} disabled={deleting}>
            Save
          </Button>
        </div>
      }
    >
      <form
        ref={formRef}
        id={id}
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy.current) return;
          const result = parseBlockForm(
            type,
            new FormData(event.currentTarget),
          );
          setError(undefined);
          if (!result.success) {
            setErrors(
              Object.fromEntries(
                result.error.issues.map((issue) => [
                  String(issue.path.at(-1)),
                  issue.message,
                ]),
              ),
            );
            return;
          }
          setErrors({});
          busy.current = true;
          setSaving(true);
          try {
            await onSave(result.data);
            onClose();
          } catch (error) {
            setError(
              error instanceof ApiError
                ? error.message
                : 'Failed to save the block.',
            );
          } finally {
            busy.current = false;
            setSaving(false);
          }
        }}
      >
        <fieldset disabled={saving || deleting} className="space-y-4">
          {type === 'TEXT' ? (
            <>
              {input('text', 'Text', 600, true, true)}
              {select('variant', 'Variant', [
                ['BODY', 'Body'],
                ['HEADING', 'Heading'],
              ])}
            </>
          ) : null}
          {type === 'BUTTON' ? (
            <>
              {select(
                'buttonType',
                'Action',
                [
                  ['URL', 'URL'],
                  ['EMAIL', 'Email'],
                  ['PHONE', 'Phone'],
                ],
                buttonType,
                setButtonType,
              )}
              {input('title', 'Title', 80, true)}
              {input('subtitle', 'Subtitle (optional)', 250)}
              {input(
                'value',
                buttonType === 'EMAIL'
                  ? 'Email'
                  : buttonType === 'PHONE'
                    ? 'Phone'
                    : 'URL',
                1000,
                true,
              )}
              {buttonType === 'EMAIL'
                ? input('message', 'Message (optional)', 1000, false, true)
                : null}
              {select('icon', 'Icon', [
                ['', 'None'],
                ['PHONE', 'Phone'],
                ['EMAIL', 'Email'],
                ['LINK', 'Link'],
                ['TELEGRAM', 'Telegram'],
              ])}
            </>
          ) : null}
          {type === 'DIVIDER' ? (
            <>
              {select(
                'variant',
                'Variant',
                [
                  ['LINE', 'Line'],
                  ['SPACER', 'Spacer'],
                  ['LINE_WITH_TEXT', 'Line with text'],
                ],
                dividerVariant,
                setDividerVariant,
              )}
              {dividerVariant === 'LINE_WITH_TEXT'
                ? input('text', 'Text', 80, true)
                : null}
            </>
          ) : null}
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
