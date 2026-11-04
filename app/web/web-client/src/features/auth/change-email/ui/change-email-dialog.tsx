'use client';
import { useId, useState } from 'react';

import { useSecurityRequest } from '@/features/auth/security/lib/use-security-request';
import {
  SecurityDialog,
  type SecurityDialogProps,
} from '@/features/auth/security/ui/security-dialog';
import { useAuth } from '@/features/auth/session';
import { VerificationCodeForm } from '@/features/auth/verification';
import { Button, Input } from '@/shared/ui';

import {
  confirmEmailChange,
  type EmailChallenge,
  resendEmailChange,
  startEmailChange,
  verifyCurrentEmail,
} from '../api/change-email';

export function ChangeEmailDialog(props: SecurityDialogProps) {
  const { user } = useAuth();
  const id = useId();
  const [challenge, setChallenge] = useState<EmailChallenge>();
  const [email, setEmail] = useState('');
  const [success, setSuccess] = useState(false);
  const request = useSecurityRequest();
  return (
    <SecurityDialog
      {...props}
      title="Change email"
      {...request}
      success={success}
      onRestart={() => setChallenge(undefined)}
    >
      {!challenge ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const next = String(data.get('email')).trim();
            void request
              .run(async () => {
                const result = await startEmailChange(
                  next,
                  String(data.get('password')),
                );
                setEmail(next);
                setChallenge(result);
                form.reset();
              })
              .catch(() => {});
          }}
        >
          <fieldset disabled={request.busy} className="space-y-4">
            <div>
              <label htmlFor={`${id}-email`}>New email</label>
              <Input
                id={`${id}-email`}
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label htmlFor={`${id}-password`}>Current password</label>
              <Input
                id={`${id}-password`}
                name="password"
                type="password"
                autoComplete="current-password"
                minLength={8}
                maxLength={128}
                required
              />
            </div>
            <Button type="submit" loading={request.busy}>
              Send code
            </Button>
          </fieldset>
        </form>
      ) : (
        <>
          <p className="mb-4 text-sm break-words">
            Enter the code sent to{' '}
            {challenge.step === 'verify-current-email' ? user?.email : email}.
          </p>
          <VerificationCodeForm
            key={challenge.step}
            submitText="Confirm"
            disabled={request.busy}
            isSubmitting={request.busy}
            onVerify={(code) =>
              request.run(async () => {
                if (challenge.step === 'verify-current-email')
                  setChallenge(
                    await verifyCurrentEmail(challenge.challengeId, code),
                  );
                else {
                  await confirmEmailChange(challenge.challengeId, code);
                  setChallenge(undefined);
                  setEmail('');
                  setSuccess(true);
                }
              })
            }
            onResend={() =>
              request.run(async () => {
                setChallenge(await resendEmailChange(challenge.challengeId));
              })
            }
          />
        </>
      )}
    </SecurityDialog>
  );
}
