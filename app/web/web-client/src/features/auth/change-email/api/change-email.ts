import { apiClient } from '@/shared/api';
export type EmailChallenge = {
  challengeId: string;
  step: 'verify-current-email' | 'verify-new-email';
};
export const startEmailChange = (newEmail: string, currentPassword: string) =>
  apiClient<EmailChallenge>('/auth/email-change/start', {
    method: 'POST',
    body: { newEmail, currentPassword },
  });
export const verifyCurrentEmail = (challengeId: string, code: string) =>
  apiClient<EmailChallenge>('/auth/email-change/verify-current', {
    method: 'POST',
    body: { challengeId, code },
  });
export const confirmEmailChange = (challengeId: string, code: string) =>
  apiClient<void>('/auth/email-change/confirm', {
    method: 'POST',
    body: { challengeId, code },
  });
export const resendEmailChange = (challengeId: string) =>
  apiClient<EmailChallenge>('/auth/email-change/resend', {
    method: 'POST',
    body: { challengeId },
  });
