import { apiClient } from '@/shared/api';
export const startTwoFactorChange = (action: 'enable' | 'disable') =>
  apiClient<{ challengeId: string }>(`/auth/2fa/${action}/start`, {
    method: 'POST',
  });
export const confirmTwoFactorChange = (
  action: 'enable' | 'disable',
  challengeId: string,
  code: string,
) =>
  apiClient<void>(`/auth/2fa/${action}/confirm`, {
    method: 'POST',
    body: { challengeId, code },
  });
export const resendTwoFactorChange = (challengeId: string) =>
  apiClient<void>('/auth/2fa/settings/resend', {
    method: 'POST',
    body: { challengeId },
  });
