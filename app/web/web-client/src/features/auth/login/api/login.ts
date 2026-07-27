import { apiClient } from '@/shared/api';

import type { LoginRequest, LoginResponse } from '../model/login.types';

export function login(data: LoginRequest): Promise<LoginResponse> {
  return apiClient<LoginResponse>('/auth/login', {
    method: 'POST',
    body: data,
  });
}
