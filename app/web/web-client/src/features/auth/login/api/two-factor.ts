import { apiClient } from '@/shared/api';

import type {
  ResendTwoFactorCodeRequest,
  VerifyTwoFactorRequest,
  VerifyTwoFactorResponse,
} from '../model/two-factor.types';

export function verifyTwoFactor(
  data: VerifyTwoFactorRequest,
): Promise<VerifyTwoFactorResponse> {
  return apiClient<VerifyTwoFactorResponse>('/auth/login/2fa/verify', {
    method: 'POST',
    body: data,
  });
}

export function resendTwoFactorCode(
  data: ResendTwoFactorCodeRequest,
): Promise<void> {
  return apiClient<void>('/auth/login/2fa/resend', {
    method: 'POST',
    body: data,
  });
}
