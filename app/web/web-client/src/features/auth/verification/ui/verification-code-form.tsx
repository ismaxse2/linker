'use client';

import { FormEvent, useEffect, useState } from 'react';

import { Button, Field, FieldError, Label, OtpInput } from '@/shared/ui';

const DEFAULT_CODE_LENGTH = 6;
const DEFAULT_COOLDOWN_SECONDS = 60;

export type VerificationCodeFormProps = {
  label?: string;
  submitText: string;
  error?: string;
  codeLength?: number;
  cooldownSeconds?: number;
  isSubmitting?: boolean;
  isResending?: boolean;
  disabled?: boolean;
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
};

function formatTimer(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

export function VerificationCodeForm({
  label = 'Verification code',
  submitText,
  error,
  codeLength = DEFAULT_CODE_LENGTH,
  cooldownSeconds = DEFAULT_COOLDOWN_SECONDS,
  isSubmitting = false,
  isResending = false,
  disabled = false,
  onVerify,
  onResend,
}: VerificationCodeFormProps) {
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [resendCooldown, setResendCooldown] = useState(cooldownSeconds);

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setResendCooldown((currentValue) => currentValue - 1);
    }, 1000);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [resendCooldown]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (code.length !== codeLength) {
      setCodeError(`Enter the ${codeLength}-digit verification code.`);
      return;
    }

    setCodeError(undefined);

    try {
      await onVerify(code);
    } catch {
      // The parent component displays the request error.
    }
  }

  async function handleResend() {
    if (resendCooldown > 0) {
      return;
    }

    try {
      await onResend();
      setResendCooldown(cooldownSeconds);
    } catch {
      // The parent component displays the request error.
    }
  }

  function handleCodeChange(nextCode: string) {
    setCode(nextCode);

    if (codeError) {
      setCodeError(undefined);
    }
  }

  const displayedError = codeError ?? error;

  const isFormDisabled = disabled || isSubmitting;
  const isResendDisabled =
    disabled || isSubmitting || isResending || resendCooldown > 0;

  const resendText =
    resendCooldown > 0
      ? `Send code again in ${formatTimer(resendCooldown)}`
      : 'Send code again';

  return (
    <form className="w-full space-y-5" onSubmit={handleSubmit} noValidate>
      <Field>
        <Label className="text-center">{label}</Label>

        <OtpInput
          value={code}
          length={codeLength}
          error={Boolean(displayedError)}
          disabled={isFormDisabled}
          autoFocus
          aria-describedby={
            displayedError ? 'verification-code-error' : undefined
          }
          onChange={handleCodeChange}
        />

        {displayedError ? (
          <FieldError id="verification-code-error" className="text-center">
            {displayedError}
          </FieldError>
        ) : null}
      </Field>

      <Button
        type="submit"
        loading={isSubmitting}
        disabled={disabled}
        className="w-full"
      >
        {submitText}
      </Button>

      <Button
        type="button"
        variant="link"
        loading={isResending}
        disabled={isResendDisabled}
        className="mx-auto flex text-sm"
        onClick={() => void handleResend()}
      >
        {resendText}
      </Button>
    </form>
  );
}
