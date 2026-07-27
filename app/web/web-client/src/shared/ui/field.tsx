import type { HTMLAttributes } from 'react';

import { cn } from '@/shared/lib';

export type FieldProps = HTMLAttributes<HTMLDivElement>;

export function Field({ className, ...props }: FieldProps) {
  return <div className={cn('space-y-2', className)} {...props} />;
}
