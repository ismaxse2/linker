'use client';

import {
  type ChangeEvent,
  type ClipboardEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  useRef,
} from 'react';

import { cn } from '@/shared/lib';

export type OtpInputProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> & {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  error?: boolean;
  autoFocus?: boolean;
  inputName?: string;
};

function normalizeCode(value: string, length: number) {
  return value.replace(/\D/g, '').slice(0, length);
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  error = false,
  autoFocus = false,
  inputName,
  className,
  ...props
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const normalizedValue = normalizeCode(value, length);

  const digits = Array.from(
    { length },
    (_, index) => normalizedValue[index] ?? '',
  );

  function focusInput(index: number) {
    inputRefs.current[index]?.focus();
    inputRefs.current[index]?.select();
  }

  function updateDigit(index: number, digit: string) {
    const nextDigits = [...digits];

    nextDigits[index] = digit;

    onChange(nextDigits.join(''));

    if (digit && index < length - 1) {
      focusInput(index + 1);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>, index: number) {
    const enteredValue = event.target.value.replace(/\D/g, '');

    if (!enteredValue) {
      updateDigit(index, '');
      return;
    }

    if (enteredValue.length === 1) {
      updateDigit(index, enteredValue);
      return;
    }

    const nextDigits = [...digits];

    enteredValue
      .slice(0, length - index)
      .split('')
      .forEach((digit, offset) => {
        nextDigits[index + offset] = digit;
      });

    onChange(nextDigits.join(''));

    const nextIndex = Math.min(index + enteredValue.length, length - 1);

    focusInput(nextIndex);
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    index: number,
  ) {
    if (event.key === 'Backspace') {
      event.preventDefault();

      if (digits[index]) {
        updateDigit(index, '');
        return;
      }

      if (index > 0) {
        const previousIndex = index - 1;
        const nextDigits = [...digits];

        nextDigits[previousIndex] = '';

        onChange(nextDigits.join(''));
        focusInput(previousIndex);
      }

      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusInput(index - 1);
      return;
    }

    if (event.key === 'ArrowRight' && index < length - 1) {
      event.preventDefault();
      focusInput(index + 1);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();

    const pastedCode = normalizeCode(
      event.clipboardData.getData('text'),
      length,
    );

    if (!pastedCode) {
      return;
    }

    onChange(pastedCode);

    const lastFilledIndex = Math.min(pastedCode.length, length) - 1;

    focusInput(Math.max(lastFilledIndex, 0));
  }

  return (
    <div
      role="group"
      aria-label="Verification code"
      className={cn('flex w-full justify-center gap-1', className)}
      onPaste={handlePaste}
      {...props}
    >
      {inputName ? (
        <input type="hidden" name={inputName} value={normalizedValue} />
      ) : null}

      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            inputRefs.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          value={digit}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={error}
          className={cn(
            'size-12 border bg-[var(--otp-background)]',
            'text-center text-xl font-medium text-[var(--otp-text)]',
            'transition outline-none',
            'focus:z-10 focus:border-[var(--otp-border-focus)]',
            'disabled:cursor-not-allowed disabled:opacity-60',
            index === 0 && 'rounded-l-lg',
            index === length - 1 && 'rounded-r-lg',
            index > 0 && '-ml-px',
            error
              ? 'border-[var(--otp-border-error)]'
              : 'border-[var(--otp-border)]',
          )}
          onChange={(event) => {
            handleChange(event, index);
          }}
          onKeyDown={(event) => {
            handleKeyDown(event, index);
          }}
          onFocus={(event) => {
            event.currentTarget.select();
          }}
        />
      ))}
    </div>
  );
}
