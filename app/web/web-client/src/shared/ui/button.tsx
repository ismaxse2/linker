import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/shared/lib';

import { Spinner } from './spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'link';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  loading?: boolean;
};

const baseClassName =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2 font-medium transition disabled:cursor-not-allowed disabled:opacity-60';

const variantClassNames: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-[var(--button-primary-background)] text-[var(--button-primary-text)] hover:bg-[var(--button-primary-background-hover)]',
  secondary:
    'border-[var(--button-secondary-border)] text-[var(--button-secondary-text)] hover:bg-[var(--button-secondary-background-hover)]',
  link: [
    'rounded-none border-transparent bg-transparent px-0 py-0',
    'text-[var(--button-link-text)] underline-offset-4',
    'hover:text-[var(--button-link-text-hover)] hover:underline',
  ].join(' '),
};

export function Button({
  variant = 'primary',
  type = 'button',
  className,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(baseClassName, variantClassNames[variant], className)}
      {...props}
    >
      {loading ? <Spinner size="sm" aria-hidden="true" /> : null}

      <span>{children}</span>
    </button>
  );
}
