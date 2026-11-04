import type { User } from '@/entities/user';
import { apiClient, refreshAccessToken } from '@/shared/api';

type RefreshResponse = {
  accessToken: string;
};

export async function refreshSession(
  signal?: AbortSignal,
): Promise<RefreshResponse> {
  return { accessToken: await refreshAccessToken(signal) };
}

export function getCurrentUser(): Promise<User> {
  return apiClient<User>('/auth/me');
}

export function logout(): Promise<void> {
  return apiClient<void>('/auth/logout', {
    method: 'POST',
  });
}
