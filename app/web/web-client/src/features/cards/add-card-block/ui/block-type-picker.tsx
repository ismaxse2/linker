'use client';

import { Minus, MousePointer2, Type } from 'lucide-react';

import type { CardBlockType } from '@/entities/card-block';

type BlockTypePickerProps = {
  value?: CardBlockType;
  onChange: (type: CardBlockType) => void;
};

const options = [
  {
    type: 'TEXT',
    title: 'Text',
    description: 'Add a heading or a paragraph.',
    icon: Type,
  },
  {
    type: 'BUTTON',
    title: 'Button',
    description: 'Add a button with a link.',
    icon: MousePointer2,
  },
  {
    type: 'DIVIDER',
    title: 'Divider',
    description: 'Separate sections of your card.',
    icon: Minus,
  },
] as const;

export function BlockTypePicker({ value, onChange }: BlockTypePickerProps) {
  return (
    <div className="flex flex-col gap-3" role="group" aria-label="Block type">
      {options.map(({ type, title, description, icon: Icon }) => (
        <button
          key={type}
          type="button"
          aria-pressed={value === type}
          onClick={() => onChange(type)}
          className={[
            'flex w-full items-center gap-4 rounded-xl border p-4 text-left transition',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--input-border-focus)]',
            value === type
              ? 'border-[var(--input-border-focus)] bg-[var(--background-secondary)]'
              : 'border-[var(--input-border)] hover:bg-[var(--background-secondary)]',
          ].join(' ')}
        >
          <Icon
            className="size-6 shrink-0 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="block font-medium text-[var(--text-primary)]">
              {title}
            </span>
            <span className="mt-1 block text-sm text-[var(--text-secondary)]">
              {description}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}
