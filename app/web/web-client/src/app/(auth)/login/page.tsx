import type { Metadata } from 'next';
import Link from 'next/link';

import { LoginForm } from '@/features/auth/login/ui/login-form';

export const metadata: Metadata = {
  title: 'Sign in',
};

type LoginPageProps = {
  searchParams: Promise<{
    passwordReset?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { passwordReset } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
        </div>

        <LoginForm passwordResetSuccess={passwordReset === 'success'} />

        <p className="mt-6 text-center text-sm text-zinc-600">
          Do not have an account?{' '}
          <Link
            href="/register"
            className="font-medium text-zinc-900 underline underline-offset-4"
          >
            Create account
          </Link>
        </p>
      </section>
    </main>
  );
}
