'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/session';
import { VerificationCodeForm } from '@/features/auth/verification';
import { ApiError } from '@/shared/api';

import { resendRegistrationCode, verifyRegistration } from '../api/register';

export function VerifyRegistrationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();

  const email = searchParams.get('email')?.trim() ?? '';

  const verificationMutation = useMutation({
    mutationFn: verifyRegistration,
    onSuccess: async (response) => {
      await setSession(response.accessToken);
      router.replace('/cards');
    },
  });

  const resendMutation = useMutation({
    mutationFn: resendRegistrationCode,
  });

  async function handleVerify(code: string) {
    if (!email) {
      throw new Error(
        'Registration email is missing. Start registration again.',
      );
    }

    await verificationMutation.mutateAsync({
      email,
      code,
    });
  }

  async function handleResend() {
    if (!email) {
      throw new Error(
        'Registration email is missing. Start registration again.',
      );
    }

    await resendMutation.mutateAsync({
      email,
    });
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
      label="Verification code"
      submitText="Confirm registration"
      error={getErrorMessage()}
      isSubmitting={verificationMutation.isPending}
      isResending={resendMutation.isPending}
      onVerify={handleVerify}
      onResend={handleResend}
    />
  );
}
