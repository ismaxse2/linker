import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { VerifyPasswordResetForm } from '@/features/auth/password-reset';

export const metadata: Metadata = {
  title: 'Confirm password recovery',
};

export default function VerifyPasswordResetPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            Check your email
          </h1>

          <p className="mt-2 text-sm text-zinc-600">
            Enter the six-digit password recovery code we sent you.
          </p>
        </div>

        <Suspense
          fallback={
            <p className="text-center text-sm text-zinc-600">
              Loading password recovery...
            </p>
          }
        >
          <VerifyPasswordResetForm />
        </Suspense>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Wrong email?{' '}
          <Link
            href="/forgot-password"
            className="font-medium text-zinc-900 underline underline-offset-4"
          >
            Start again
          </Link>
        </p>
      </section>
    </main>
  );
}
