import type { User } from '@/entities/user';
import { apiClient } from '@/shared/api';

type RefreshResponse = {
  accessToken: string;
};

export function refreshSession(): Promise<RefreshResponse> {
  return apiClient<RefreshResponse>('/auth/refresh', {
    method: 'POST',
  });
}

export function getCurrentUser(): Promise<User> {
  return apiClient<User>('/auth/me');
}

export function logout(): Promise<void> {
  return apiClient<void>('/auth/logout', {
    method: 'POST',
  });
}
