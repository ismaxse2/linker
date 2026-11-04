import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ChangeEmailDialog } from '@/features/auth/change-email';
import { ChangePasswordDialog } from '@/features/auth/change-password';
import { TwoFactorDialog } from '@/features/auth/manage-two-factor';
import { AuthContext } from '@/features/auth/session/model/auth-context';
import { setAccessToken } from '@/shared/api';
import { Button } from '@/shared/ui';

function SecurityDemo({
  scenario,
  response = 'success',
}: {
  scenario: string;
  response?: string;
}) {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(
    scenario === 'email-with-2fa' || scenario === 'disable',
  );
  const [requests, setRequests] = useState(0);
  useEffect(() => {
    const original = window.fetch;
    setAccessToken('story-access');
    window.fetch = async (input, options) => {
      const url = String(input);
      if (!url.includes('/auth/')) return original(input, options);
      setRequests((value) => value + 1);
      if (response === 'waiting')
        await new Promise((resolve) => setTimeout(resolve, 1500));
      if (response === 'error')
        return Response.json(
          { message: 'Invalid current password' },
          { status: 401 },
        );
      if (response === 'expired')
        return Response.json(
          { message: 'Challenge is invalid or expired' },
          { status: 401 },
        );
      if (response === 'rate-limit')
        return Response.json({ message: 'Too many requests' }, { status: 429 });
      if (url.endsWith('/email-change/start'))
        return Response.json({
          challengeId: 'email-challenge',
          step:
            scenario === 'email-with-2fa'
              ? 'verify-current-email'
              : 'verify-new-email',
        });
      if (
        url.endsWith('/email-change/verify-current') ||
        url.endsWith('/email-change/resend')
      )
        return Response.json({
          challengeId: 'email-challenge',
          step: 'verify-new-email',
        });
      if (url.endsWith('/password-reset/verify'))
        return Response.json({ challengeId: 'password-challenge' });
      if (
        url.endsWith('/2fa/enable/start') ||
        url.endsWith('/2fa/disable/start')
      )
        return Response.json({ challengeId: 'two-factor-challenge' });
      return new Response(null, { status: 204 });
    };
    queueMicrotask(() => setReady(true));
    return () => {
      window.fetch = original;
      setAccessToken(null);
    };
  }, [scenario, response]);
  const props = { open, onClose: () => setOpen(false) };
  return ready ? (
    <AuthContext.Provider
      value={{
        user: {
          id: 'user',
          email: 'current@example.com',
          twoFactorEnabled: enabled,
        },
        isAuthenticated: true,
        isInitializing: false,
        setSession: async () => {},
        clearSession: () => {},
        logout: async () => {},
        reloadUser: async () => {
          setEnabled(true);
        },
      }}
    >
      <Button
        onClick={() => {
          setVersion((value) => value + 1);
          setOpen(true);
        }}
      >
        Open settings
      </Button>
      <p>Requests: {requests}</p>
      <p>2FA: {enabled ? 'enabled' : 'disabled'}</p>
      {scenario.startsWith('email') ? (
        <ChangeEmailDialog key={version} {...props} />
      ) : scenario === 'password' ? (
        <ChangePasswordDialog key={version} {...props} />
      ) : (
        <TwoFactorDialog
          key={version}
          {...props}
          action={scenario === 'disable' ? 'disable' : 'enable'}
        />
      )}
    </AuthContext.Provider>
  ) : null;
}
const meta = {
  title: 'Features/Auth/SecuritySettings',
  component: SecurityDemo,
  args: { scenario: 'email' },
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof SecurityDemo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const ChangeEmail: Story = {};
export const EmailWithTwoFactor: Story = {
  args: { scenario: 'email-with-2fa' },
};
export const ChangePassword: Story = { args: { scenario: 'password' } };
export const EnableTwoFactor: Story = { args: { scenario: 'enable' } };
export const DisableTwoFactor: Story = { args: { scenario: 'disable' } };
export const Waiting: Story = { args: { response: 'waiting' } };
export const WrongPassword: Story = { args: { response: 'error' } };
export const ExpiredChallenge: Story = {
  args: { scenario: 'enable', response: 'expired' },
};
export const RateLimit: Story = { args: { response: 'rate-limit' } };
