import type { Metadata } from 'next';
import Link from 'next/link';

import { RequestPasswordResetForm } from '@/features/auth/password-reset';

export const metadata: Metadata = {
  title: 'Recover password',
};

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            Recover your password
          </h1>

          <p className="mt-2 text-sm text-zinc-600">
            Enter your email and we will send you a verification code.
          </p>
        </div>

        <RequestPasswordResetForm />

        <p className="mt-6 text-center text-sm text-zinc-600">
          Remembered your password?{' '}
          <Link
            href="/login"
            className="font-medium text-zinc-900 underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
