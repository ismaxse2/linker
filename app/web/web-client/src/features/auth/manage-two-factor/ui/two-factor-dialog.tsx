'use client';
import { useState } from 'react';

import { useSecurityRequest } from '@/features/auth/security/lib/use-security-request';
import {
  SecurityDialog,
  type SecurityDialogProps,
} from '@/features/auth/security/ui/security-dialog';
import { useAuth } from '@/features/auth/session';
import { VerificationCodeForm } from '@/features/auth/verification';
import { Button } from '@/shared/ui';

import {
  confirmTwoFactorChange,
  resendTwoFactorChange,
  startTwoFactorChange,
} from '../api/two-factor';

export function TwoFactorDialog(
  props: SecurityDialogProps & { action: 'enable' | 'disable' },
) {
  const { user, reloadUser } = useAuth();
  const [challengeId, setChallengeId] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [success, setSuccess] = useState(false);
  const request = useSecurityRequest();
  return (
    <SecurityDialog
      {...props}
      title={`${props.action === 'enable' ? 'Enable' : 'Disable'} two-factor authentication`}
      {...request}
      success={success}
      signIn={props.action === 'disable'}
      onRestart={() => {
        setChallengeId('');
        setConfirmed(false);
      }}
    >
      {confirmed ? (
        <div className="space-y-4">
          <p>
            Two-factor authentication was enabled. Refresh the account status to
            continue.
          </p>
          <Button
            loading={request.busy}
            onClick={() =>
              void request
                .run(async () => {
                  await reloadUser();
                  setSuccess(true);
                })
                .catch(() => {})
            }
          >
            Refresh status
          </Button>
        </div>
      ) : !challengeId ? (
        <div className="space-y-4">
          <p>Confirm this change using a code sent to {user?.email}.</p>
          <Button
            loading={request.busy}
            onClick={() =>
              void request
                .run(async () => {
                  const result = await startTwoFactorChange(props.action);
                  setChallengeId(result.challengeId);
                })
                .catch(() => {})
            }
          >
            Send code
          </Button>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm">Enter the code sent to {user?.email}.</p>
          <VerificationCodeForm
            submitText="Confirm"
            disabled={request.busy}
            isSubmitting={request.busy}
            onVerify={(code) =>
              request.run(async () => {
                await confirmTwoFactorChange(props.action, challengeId, code);
                setChallengeId('');
                if (props.action === 'enable') {
                  setConfirmed(true);
                  await reloadUser();
                }
                setSuccess(true);
              })
            }
            onResend={() =>
              request.run(() => resendTwoFactorChange(challengeId))
            }
          />
        </>
      )}
    </SecurityDialog>
  );
}
