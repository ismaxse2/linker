'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ApiError } from '@/shared/api';
import { Button, Field, FieldError, Input, Label } from '@/shared/ui';

import { startRegistration } from '../api/register';
import {
  type RegisterFormValues,
  registerSchema,
} from '../model/register.schema';

export function RegisterForm() {
  const router = useRouter();

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isPasswordConfirmationVisible, setIsPasswordConfirmationVisible] =
    useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      passwordConfirmation: '',
    },
  });

  const registrationMutation = useMutation({
    mutationFn: startRegistration,
    onSuccess: (_, variables) => {
      router.push(
        `/register/verify?email=${encodeURIComponent(variables.email)}`,
      );
    },
    onError: (error) => {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to start registration. Please try again.';

      setError('root', {
        message,
      });
    },
  });

  const onSubmit = handleSubmit((values) => {
    registrationMutation.mutate({
      email: values.email,
      password: values.password,
    });
  });

  const passwordActionLabel = isPasswordVisible
    ? 'Hide password'
    : 'Show password';

  const passwordConfirmationActionLabel = isPasswordConfirmationVisible
    ? 'Hide password confirmation'
    : 'Show password confirmation';

  return (
    <form className="w-full space-y-5" onSubmit={onSubmit} noValidate>
      <Field>
        <Label htmlFor="email">Email</Label>

        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'email-error' : undefined}
          {...register('email')}
        />

        {errors.email ? (
          <FieldError id="email-error">{errors.email.message}</FieldError>
        ) : null}
      </Field>

      <Field>
        <Label htmlFor="password">Password</Label>

        <Input
          id="password"
          type={isPasswordVisible ? 'text' : 'password'}
          autoComplete="new-password"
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

      <Field>
        <Label htmlFor="passwordConfirmation">Confirm password</Label>

        <Input
          id="passwordConfirmation"
          type={isPasswordConfirmationVisible ? 'text' : 'password'}
          autoComplete="new-password"
          aria-invalid={Boolean(errors.passwordConfirmation)}
          aria-describedby={
            errors.passwordConfirmation
              ? 'password-confirmation-error'
              : undefined
          }
          endAction={
            <button
              type="button"
              aria-label={passwordConfirmationActionLabel}
              title={passwordConfirmationActionLabel}
              className="cursor-pointer text-[var(--input-action)] transition hover:text-[var(--input-action-hover)] focus-visible:outline-2 focus-visible:outline-offset-2"
              onClick={() => {
                setIsPasswordConfirmationVisible(
                  (currentValue) => !currentValue,
                );
              }}
            >
              {isPasswordConfirmationVisible ? (
                <EyeOff aria-hidden="true" size={18} />
              ) : (
                <Eye aria-hidden="true" size={18} />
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
        <FieldError className="mt-0">{errors.root.message}</FieldError>
      ) : null}

      <Button
        type="submit"
        loading={registrationMutation.isPending}
        className="w-full"
      >
        Create account
      </Button>
    </form>
  );
}
