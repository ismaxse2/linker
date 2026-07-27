'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { useAuth } from '@/features/auth/session';
import { ApiError } from '@/shared/api';
import { Button, Field, FieldError, Input, Label } from '@/shared/ui';

import { login } from '../api/login';
import { type LoginFormValues, loginSchema } from '../model/login.schema';

type LoginFormProps = {
  passwordResetSuccess?: boolean;
};

export function LoginForm({ passwordResetSuccess = false }: LoginFormProps) {
  const router = useRouter();
  const { setSession } = useAuth();

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: async (response) => {
      if (response.requiresTwoFactor) {
        router.push(
          `/login/2fa?challengeId=${encodeURIComponent(response.challengeId)}`,
        );

        return;
      }

      try {
        await setSession(response.accessToken);
        router.push('/cards');
      } catch {
        setError('root', {
          message: 'Unable to load your account. Please try again.',
        });
      }
    },
    onError: (error) => {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to log in. Please try again.';

      setError('root', {
        message,
      });
    },
  });

  const onSubmit = handleSubmit((values) => {
    loginMutation.mutate(values);
  });

  const passwordActionLabel = isPasswordVisible
    ? 'Hide password'
    : 'Show password';

  return (
    <form className="w-full max-w-sm space-y-5" onSubmit={onSubmit} noValidate>
      {passwordResetSuccess ? (
        <p
          role="status"
          className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-center text-sm text-zinc-700"
        >
          Your password has been changed. You can now sign in.
        </p>
      ) : null}

      <Field>
        <Label htmlFor="email">Email</Label>

        <Input
          id="email"
          type="email"
          autoComplete="email"
          disabled={loginMutation.isPending}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'email-error' : undefined}
          {...register('email')}
        />

        {errors.email ? (
          <FieldError id="email-error">{errors.email.message}</FieldError>
        ) : null}
      </Field>

      <Field>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="password">Password</Label>

          <Link
            href="/forgot-password"
            className="text-sm font-medium text-zinc-900 underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Input
          id="password"
          type={isPasswordVisible ? 'text' : 'password'}
          autoComplete="current-password"
          disabled={loginMutation.isPending}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'password-error' : undefined}
          endAction={
            <button
              type="button"
              aria-label={passwordActionLabel}
              title={passwordActionLabel}
              className="cursor-pointer text-[var(--input-action)] transition hover:text-[var(--input-action-hover)] focus-visible:outline-2 focus-visible:outline-offset-2"
              onClick={() => {
                setIsPasswordVisible((currentValue) => !currentValue);
              }}
            >
              {isPasswordVisible ? (
                <EyeOff aria-hidden="true" size={18} />
              ) : (
                <Eye aria-hidden="true" size={18} />
              )}
            </button>
          }
          {...register('password')}
        />

        {errors.password ? (
          <FieldError id="password-error">{errors.password.message}</FieldError>
        ) : null}
      </Field>

      {errors.root ? (
        <FieldError className="mt-0">{errors.root.message}</FieldError>
      ) : null}

      <Button
        type="submit"
        loading={loginMutation.isPending}
        className="w-full"
      >
        Sign in
      </Button>
    </form>
  );
}
