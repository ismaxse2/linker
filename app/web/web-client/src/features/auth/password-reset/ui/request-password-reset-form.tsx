'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import { ApiError } from '@/shared/api';
import { Button, Field, FieldError, Input, Label } from '@/shared/ui';

import { startPasswordReset } from '../api/password-reset';
import {
  type RequestPasswordResetFormValues,
  requestPasswordResetSchema,
} from '../model/password-reset.schema';

export function RequestPasswordResetForm() {
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RequestPasswordResetFormValues>({
    resolver: zodResolver(requestPasswordResetSchema),
    defaultValues: {
      email: '',
    },
  });

  const mutation = useMutation({
    mutationFn: startPasswordReset,
    onSuccess: (_, variables) => {
      router.push(
        `/forgot-password/verify?email=${encodeURIComponent(variables.email)}`,
      );
    },
    onError: (error) => {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to start password recovery. Please try again.';

      setError('root', {
        message,
      });
    },
  });

  const onSubmit = handleSubmit((values) => {
    mutation.mutate({
      email: values.email,
    });
  });

  return (
    <form className="w-full space-y-5" onSubmit={onSubmit} noValidate>
      <Field>
        <Label htmlFor="email">Email</Label>

        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="user@example.com"
          disabled={mutation.isPending}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'email-error' : undefined}
          {...register('email')}
        />

        {errors.email ? (
          <FieldError id="email-error">{errors.email.message}</FieldError>
        ) : null}
      </Field>

      {errors.root ? (
        <FieldError className="text-center">{errors.root.message}</FieldError>
      ) : null}

      <Button type="submit" className="w-full" loading={mutation.isPending}>
        Send recovery code
      </Button>
    </form>
  );
}
