import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must contain at least 8 characters')
      .max(128, 'Password must contain no more than 128 characters'),
    passwordConfirmation: z.string(),
  })
  .refine((values) => values.password === values.passwordConfirmation, {
    message: 'Passwords do not match',
    path: ['passwordConfirmation'],
  });

export const verifyRegistrationSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the six-digit verification code'),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export type VerifyRegistrationFormValues = z.infer<
  typeof verifyRegistrationSchema
>;
