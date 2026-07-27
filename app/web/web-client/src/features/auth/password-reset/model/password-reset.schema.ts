import { z } from 'zod';

export const requestPasswordResetSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.'),
});

export type RequestPasswordResetFormValues = z.infer<
  typeof requestPasswordResetSchema
>;

export const setNewPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, 'Password is required.')
      .min(8, 'Password must contain at least 8 characters.')
      .max(128, 'Password must contain no more than 128 characters.'),
    passwordConfirmation: z.string().min(1, 'Confirm your password.'),
  })
  .refine(
    ({ password, passwordConfirmation }) => password === passwordConfirmation,
    {
      message: 'Passwords do not match.',
      path: ['passwordConfirmation'],
    },
  );

export type SetNewPasswordFormValues = z.infer<typeof setNewPasswordSchema>;
