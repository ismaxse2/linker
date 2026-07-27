import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { SetNewPasswordForm } from '@/features/auth/password-reset';

export const metadata: Metadata = {
  title: 'Set new password',
};

export default function NewPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            Set a new password
          </h1>

          <p className="mt-2 text-sm text-zinc-600">
            Choose a new password for your account.
          </p>
        </div>

        <Suspense
          fallback={
            <p className="text-center text-sm text-zinc-600">
              Loading password form...
            </p>
          }
        >
          <SetNewPasswordForm />
        </Suspense>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Return to{' '}
          <Link
            href="/login"
            className="font-medium text-zinc-900 underline underline-offset-4"
          >
            sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
