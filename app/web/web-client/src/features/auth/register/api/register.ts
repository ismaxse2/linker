import { apiClient } from '@/shared/api';

import type {
  ResendRegistrationCodeRequest,
  StartRegistrationRequest,
  VerifyRegistrationRequest,
  VerifyRegistrationResponse,
} from '../model/register.types';

export function startRegistration(
  data: StartRegistrationRequest,
): Promise<void> {
  return apiClient<void>('/auth/register/start', {
    method: 'POST',
    body: data,
  });
}

export function verifyRegistration(
  data: VerifyRegistrationRequest,
): Promise<VerifyRegistrationResponse> {
  return apiClient<VerifyRegistrationResponse>('/auth/register/verify', {
    method: 'POST',
    body: data,
  });
}

export function resendRegistrationCode(
  data: ResendRegistrationCodeRequest,
): Promise<void> {
  return apiClient<void>('/auth/register/resend', {
    method: 'POST',
    body: data,
  });
}
