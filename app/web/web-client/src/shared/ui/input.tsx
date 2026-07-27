import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/shared/lib';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  endAction?: ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, endAction, disabled, ...props }, ref) => {
    return (
      <div className="relative">
        <input
          ref={ref}
          disabled={disabled}
          className={cn(
            'w-full rounded-lg border border-[var(--input-border)]',
            'bg-[var(--input-background)] px-3 py-2',
            'text-[var(--input-text)] placeholder:text-[var(--input-placeholder)]',
            'transition outline-none',
            'focus:border-[var(--input-border-focus)]',
            'disabled:cursor-not-allowed disabled:opacity-60',
            endAction && 'pr-11',
            className,
          )}
          {...props}
        />

        {endAction ? (
          <div
            className={cn(
              'absolute inset-y-0 right-0 flex items-center pr-3',
              disabled && 'pointer-events-none opacity-60',
            )}
          >
            {endAction}
          </div>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
