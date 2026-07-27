'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ApiError } from '@/shared/api';
import { Button, Field, FieldError, Input, Label } from '@/shared/ui';

import { completePasswordReset } from '../api/password-reset';
import {
  type SetNewPasswordFormValues,
  setNewPasswordSchema,
} from '../model/password-reset.schema';

export function SetNewPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const challengeId = searchParams.get('challengeId')?.trim() ?? '';

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SetNewPasswordFormValues>({
    resolver: zodResolver(setNewPasswordSchema),
    defaultValues: {
      password: '',
      passwordConfirmation: '',
    },
  });

  const mutation = useMutation({
    mutationFn: completePasswordReset,
    onSuccess: () => {
      router.replace('/login?passwordReset=success');
    },
    onError: (error) => {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to change your password. Please try again.';

      setError('root', {
        message,
      });
    },
  });

  const onSubmit = handleSubmit((values) => {
    if (!challengeId) {
      setError('root', {
        message: 'Password recovery challenge is missing. Start again.',
      });

      return;
    }

    mutation.mutate({
      challengeId,
      password: values.password,
    });
  });

  return (
    <form className="w-full space-y-5" onSubmit={onSubmit} noValidate>
      <Field>
        <Label htmlFor="password">New password</Label>

        <Input
          id="password"
          type={isPasswordVisible ? 'text' : 'password'}
          autoComplete="new-password"
          disabled={mutation.isPending}
          aria-describedby={errors.password ? 'password-error' : undefined}
          endAction={
            <button
              type="button"
              aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
              onClick={() => {
                setIsPasswordVisible((currentValue) => !currentValue);
              }}
            >
              {isPasswordVisible ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          }
          {...register('password')}
        />

        {errors.password ? (
          <FieldError id="password-error">{errors.password.message}</FieldError>
        ) : null}
      </Field>

      <Field>
        <Label htmlFor="passwordConfirmation">Confirm new password</Label>

        <Input
          id="passwordConfirmation"
          type={isConfirmationVisible ? 'text' : 'password'}
          autoComplete="new-password"
          disabled={mutation.isPending}
          aria-describedby={
            errors.passwordConfirmation
              ? 'password-confirmation-error'
              : undefined
          }
          endAction={
            <button
              type="button"
              aria-label={
                isConfirmationVisible
                  ? 'Hide password confirmation'
                  : 'Show password confirmation'
              }
              onClick={() => {
                setIsConfirmationVisible((currentValue) => !currentValue);
              }}
            >
              {isConfirmationVisible ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          }
          {...register('passwordConfirmation')}
        />

        {errors.passwordConfirmation ? (
          <FieldError id="password-confirmation-error">
            {errors.passwordConfirmation.message}
          </FieldError>
        ) : null}
      </Field>

      {errors.root ? (
        <FieldError className="text-center">{errors.root.message}</FieldError>
      ) : null}

      <Button
        type="submit"
        className="w-full"
        loading={mutation.isPending}
        disabled={!challengeId}
      >
        Change password
      </Button>
    </form>
  );
}
