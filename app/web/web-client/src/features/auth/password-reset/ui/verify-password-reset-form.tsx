'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';

import { VerificationCodeForm } from '@/features/auth/verification';
import { ApiError } from '@/shared/api';

import {
  resendPasswordResetCode,
  verifyPasswordReset,
} from '../api/password-reset';

export function VerifyPasswordResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const email = searchParams.get('email')?.trim() ?? '';

  const verificationMutation = useMutation({
    mutationFn: async (code: string) => {
      if (!email) {
        throw new Error('Password recovery email is missing. Start again.');
      }

      return verifyPasswordReset({
        email,
        code,
      });
    },
    onSuccess: (response) => {
      router.push(
        `/forgot-password/new-password?challengeId=${encodeURIComponent(
          response.challengeId,
        )}`,
      );
    },
  });

  const resendMutation = useMutation({
    mutationFn: async () => {
      if (!email) {
        throw new Error('Password recovery email is missing. Start again.');
      }

      await resendPasswordResetCode({
        email,
      });
    },
  });

  async function handleVerify(code: string): Promise<void> {
    await verificationMutation.mutateAsync(code);
  }

  async function handleResend(): Promise<void> {
    await resendMutation.mutateAsync();
  }

  function getErrorMessage(): string | undefined {
    const error = verificationMutation.error ?? resendMutation.error;

    if (!error) {
      return undefined;
    }

    if (error instanceof ApiError) {
      return error.message;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'Something went wrong. Please try again.';
  }

  return (
    <VerificationCodeForm
      label="Password recovery code"
      submitText="Continue"
      error={getErrorMessage()}
      isSubmitting={verificationMutation.isPending}
      isResending={resendMutation.isPending}
      disabled={!email}
      onVerify={handleVerify}
      onResend={handleResend}
    />
  );
}
