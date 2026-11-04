'use client';
import { useId, useState } from 'react';

import {
  completePasswordReset,
  resendPasswordResetCode,
  startPasswordReset,
  verifyPasswordReset,
} from '@/features/auth/password-reset/api/password-reset';
import { setNewPasswordSchema } from '@/features/auth/password-reset/model/password-reset.schema';
import { useSecurityRequest } from '@/features/auth/security/lib/use-security-request';
import {
  SecurityDialog,
  type SecurityDialogProps,
} from '@/features/auth/security/ui/security-dialog';
import { useAuth } from '@/features/auth/session';
import { VerificationCodeForm } from '@/features/auth/verification';
import { Button, Input } from '@/shared/ui';

export function ChangePasswordDialog(props: SecurityDialogProps) {
  const { user } = useAuth();
  const id = useId();
  const email = user?.email ?? '';
  const [step, setStep] = useState<'start' | 'code' | 'password'>('start');
  const [challengeId, setChallengeId] = useState('');
  const [success, setSuccess] = useState(false);
  const [validation, setValidation] = useState<string>();
  const request = useSecurityRequest();
  return (
    <SecurityDialog
      {...props}
      title="Change password"
      {...request}
      success={success}
      onRestart={() => {
        setStep('start');
        setChallengeId('');
      }}
    >
      {step === 'start' ? (
        <div className="space-y-4">
          <p>We will send a verification code to {email}.</p>
          <Button
            loading={request.busy}
            onClick={() =>
              void request
                .run(async () => {
                  await startPasswordReset({ email });
                  setStep('code');
                })
                .catch(() => {})
            }
          >
            Send code
          </Button>
        </div>
      ) : step === 'code' ? (
        <>
          <p className="mb-4 text-sm">Enter the code sent to {email}.</p>
          <VerificationCodeForm
            submitText="Verify"
            disabled={request.busy}
            isSubmitting={request.busy}
            onVerify={(code) =>
              request.run(async () => {
                const result = await verifyPasswordReset({ email, code });
                setChallengeId(result.challengeId);
                setStep('password');
              })
            }
            onResend={() =>
              request.run(() => resendPasswordResetCode({ email }))
            }
          />
        </>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const parsed = setNewPasswordSchema.safeParse({
              password: data.get('password'),
              passwordConfirmation: data.get('confirmation'),
            });
            if (!parsed.success) {
              setValidation(parsed.error.issues[0].message);
              return;
            }
            setValidation(undefined);
            void request
              .run(async () => {
                await completePasswordReset({
                  challengeId,
                  password: parsed.data.password,
                });
                form.reset();
                setChallengeId('');
                setStep('start');
                setSuccess(true);
              })
              .catch(() => {});
          }}
        >
          <fieldset disabled={request.busy} className="space-y-4">
            <div>
              <label htmlFor={`${id}-password`}>New password</label>
              <Input
                id={`${id}-password`}
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
            </div>
            <div>
              <label htmlFor={`${id}-confirmation`}>Confirm password</label>
              <Input
                id={`${id}-confirmation`}
                name="confirmation"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
            </div>
            <Button type="submit" loading={request.busy}>
              Save password
            </Button>
          </fieldset>
          {validation ? (
            <p role="alert" className="text-sm text-[var(--text-error)]">
              {validation}
            </p>
          ) : null}
        </form>
      )}
    </SecurityDialog>
  );
}
