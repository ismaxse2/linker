'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/session';
import { VerificationCodeForm } from '@/features/auth/verification';
import { ApiError } from '@/shared/api';

import { resendTwoFactorCode, verifyTwoFactor } from '../api/two-factor';

export function VerifyTwoFactorForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();

  const challengeId = searchParams.get('challengeId')?.trim() ?? '';

  const verificationMutation = useMutation({
    mutationFn: async (code: string) => {
      if (!challengeId) {
        throw new Error('Two-factor challenge is missing. Sign in again.');
      }

      const response = await verifyTwoFactor({
        challengeId,
        code,
      });

      await setSession(response.accessToken);
    },
    onSuccess: () => {
      router.replace('/cards');
    },
  });

  const resendMutation = useMutation({
    mutationFn: async () => {
      if (!challengeId) {
        throw new Error('Two-factor challenge is missing. Sign in again.');
      }

      await resendTwoFactorCode({
        challengeId,
      });
    },
  });

  async function handleVerify(code: string) {
    await verificationMutation.mutateAsync(code);
  }

  async function handleResend() {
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
      label="Authentication code"
      submitText="Sign in"
      error={getErrorMessage()}
      isSubmitting={verificationMutation.isPending}
      isResending={resendMutation.isPending}
      disabled={!challengeId}
      onVerify={handleVerify}
      onResend={handleResend}
    />
  );
}
