import { apiClient } from '@/shared/api';

import type {
  CompletePasswordResetRequest,
  StartPasswordResetRequest,
  VerifyPasswordResetRequest,
  VerifyPasswordResetResponse,
} from '../model/password-reset.types';

export function startPasswordReset(
  data: StartPasswordResetRequest,
): Promise<void> {
  return apiClient<void>('/auth/password-reset/start', {
    method: 'POST',
    body: data,
  });
}

export function resendPasswordResetCode(
  data: StartPasswordResetRequest,
): Promise<void> {
  return apiClient<void>('/auth/password-reset/resend', {
    method: 'POST',
    body: data,
  });
}

export function verifyPasswordReset(
  data: VerifyPasswordResetRequest,
): Promise<VerifyPasswordResetResponse> {
  return apiClient<VerifyPasswordResetResponse>('/auth/password-reset/verify', {
    method: 'POST',
    body: data,
  });
}

export function completePasswordReset(
  data: CompletePasswordResetRequest,
): Promise<void> {
  return apiClient<void>('/auth/password-reset/complete', {
    method: 'POST',
    body: data,
  });
}
