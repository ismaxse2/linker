import {
  type ButtonHTMLAttributes,
  Children,
  cloneElement,
  type ReactElement,
  type SyntheticEvent,
} from 'react';
import { Slot, Slottable } from '@radix-ui/react-slot';

import { cn } from '@/shared/lib';

import { Spinner } from './spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'link' | 'ghost';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  loading?: boolean;
  asChild?: boolean;
};

const baseClassName =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2 font-medium transition disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60';

const variantClassNames: Record<ButtonVariant, string> = {
  ghost:
    'border-transparent bg-transparent text-[var(--text-primary)] hover:bg-[var(--button-ghost-background-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--input-border-focus)]',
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
  asChild = false,
  ...props
}: ButtonProps) {
  const blocked = Boolean(disabled || loading);
  const styles = cn(baseClassName, variantClassNames[variant], className);
  if (asChild) {
    const child = Children.only(children) as ReactElement<
      Record<string, unknown>
    >;
    const prevent = (event: SyntheticEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const safeChild = blocked
      ? cloneElement(child, {
          onClick: prevent,
          onClickCapture: prevent,
          onAuxClick: prevent,
          onAuxClickCapture: prevent,
          onKeyDown: prevent,
          onKeyDownCapture: prevent,
          onKeyUp: prevent,
          onKeyUpCapture: prevent,
          tabIndex: -1,
          'aria-disabled': true,
        })
      : child;
    return (
      <Slot
        {...props}
        className={styles}
        aria-busy={loading}
        aria-disabled={blocked || undefined}
        {...(blocked
          ? {
              tabIndex: -1,
              onClick: prevent,
              onClickCapture: prevent,
              onAuxClick: prevent,
              onAuxClickCapture: prevent,
              onKeyDown: prevent,
              onKeyDownCapture: prevent,
            }
          : {})}
      >
        {loading ? <Spinner size="sm" aria-hidden="true" /> : null}
        <Slottable>{safeChild}</Slottable>
      </Slot>
    );
  }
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
