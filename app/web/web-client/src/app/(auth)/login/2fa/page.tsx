import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { VerifyTwoFactorForm } from '@/features/auth/login/ui/verify-two-factor-form';

export const metadata: Metadata = {
  title: 'Two-factor authentication',
};

export default function TwoFactorLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            Check your email
          </h1>

          <p className="mt-2 text-sm text-zinc-600">
            Enter the six-digit authentication code we sent you.
          </p>
        </div>

        <Suspense
          fallback={
            <p className="text-center text-sm text-zinc-600">
              Loading authentication...
            </p>
          }
        >
          <VerifyTwoFactorForm />
        </Suspense>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Having trouble?{' '}
          <Link
            href="/login"
            className="font-medium text-zinc-900 underline underline-offset-4"
          >
            Sign in again
          </Link>
        </p>
      </section>
    </main>
  );
}
