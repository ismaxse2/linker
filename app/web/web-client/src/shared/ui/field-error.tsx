import type { HTMLAttributes } from 'react';

import { cn } from '@/shared/lib';

export type FieldErrorProps = HTMLAttributes<HTMLParagraphElement>;

export function FieldError({ className, ...props }: FieldErrorProps) {
  return (
    <p
      role="alert"
      className={cn('mt-2 text-sm text-[var(--field-error-text)]', className)}
      {...props}
    />
  );
}
