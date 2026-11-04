'use client';
import { type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/features/auth/session';
import { Button, Modal } from '@/shared/ui';

export type SecurityDialogProps = {
  open: boolean;
  onClose: () => void;
  onAfterClose?: () => void;
};
export function SecurityDialog({
  open,
  onClose,
  onAfterClose,
  title,
  busy,
  success,
  signIn = true,
  error,
  expired,
  onRestart,
  children,
}: SecurityDialogProps & {
  title: string;
  busy: boolean;
  success: boolean;
  signIn?: boolean;
  error?: string;
  expired?: boolean;
  onRestart: () => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const { clearSession } = useAuth();
  const finish = () => {
    if (signIn) {
      clearSession();
      router.replace('/login');
    } else onClose();
  };
  return (
    <Modal
      open={open}
      onClose={success ? finish : onClose}
      onAfterClose={onAfterClose}
      title={title}
      closeDisabled={busy}
    >
      {success ? (
        <div className="space-y-4">
          <p role="status">
            Your security settings have been updated.
            {signIn ? ' Please sign in again.' : ''}
          </p>
          <Button onClick={finish}>{signIn ? 'Sign in' : 'Done'}</Button>
        </div>
      ) : (
        <>
          {children}
          {error ? (
            <p role="alert" className="mt-4 text-sm text-[var(--text-error)]">
              {error}
            </p>
          ) : null}
          {expired ? (
            <Button
              className="mt-3"
              variant="secondary"
              disabled={busy}
              onClick={onRestart}
            >
              Start again
            </Button>
          ) : null}
        </>
      )}
    </Modal>
  );
}
