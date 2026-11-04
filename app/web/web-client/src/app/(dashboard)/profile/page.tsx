'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { ChangeEmailDialog } from '@/features/auth/change-email';
import { ChangePasswordDialog } from '@/features/auth/change-password';
import { TwoFactorDialog } from '@/features/auth/manage-two-factor';
import { useAuth } from '@/features/auth/session';
import { Button } from '@/shared/ui';

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [dialog, setDialog] = useState<'email' | 'password' | '2fa'>();
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [action, setAction] = useState<'enable' | 'disable'>('enable');
  const show = (next: 'email' | 'password' | '2fa') => {
    setDialog(next);
    setVersion((value) => value + 1);
    setAction(user?.twoFactorEnabled ? 'disable' : 'enable');
    setOpen(true);
  };
  const dialogProps = {
    open,
    onClose: () => setOpen(false),
    onAfterClose: () => setDialog(undefined),
  };

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-10">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
        Profile
      </h1>
      <div className="mt-6 divide-y divide-zinc-200">
        <section className="space-y-3 py-5">
          <h2 className="font-semibold">Email</h2>
          <p className="text-sm break-words text-[var(--text-secondary)]">
            {user?.email}
          </p>
          <Button
            variant="secondary"
            disabled={Boolean(dialog) || loading}
            onClick={() => show('email')}
          >
            Change email
          </Button>
        </section>
        <section className="space-y-3 py-5">
          <h2 className="font-semibold">Password</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Verify your email to set a new password.
          </p>
          <Button
            variant="secondary"
            disabled={Boolean(dialog) || loading}
            onClick={() => show('password')}
          >
            Change password
          </Button>
        </section>
        <section className="space-y-3 py-5">
          <h2 className="font-semibold">Two-factor authentication</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {user?.twoFactorEnabled ? 'Enabled' : 'Disabled'} - Verification
            codes by email
          </p>
          <Button
            variant="secondary"
            disabled={Boolean(dialog) || loading}
            onClick={() => show('2fa')}
          >
            {user?.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
          </Button>
        </section>
      </div>
      {dialog === 'email' ? (
        <ChangeEmailDialog key={version} {...dialogProps} />
      ) : null}
      {dialog === 'password' ? (
        <ChangePasswordDialog key={version} {...dialogProps} />
      ) : null}
      {dialog === '2fa' ? (
        <TwoFactorDialog key={version} {...dialogProps} action={action} />
      ) : null}
      <Button
        variant="secondary"
        className="mt-8"
        loading={loading}
        onClick={async () => {
          if (loading) return;
          setLoading(true);
          setError(undefined);
          try {
            await logout();
          } catch {
            setError('Could not finish signing out on the server.');
          } finally {
            router.replace('/login');
          }
        }}
      >
        Sign out
      </Button>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-[var(--text-error)]">
          {error}
        </p>
      ) : null}
    </main>
  );
}
