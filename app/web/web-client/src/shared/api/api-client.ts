import {
  getAccessToken,
  getSessionGeneration,
  invalidateSession,
} from './access-token';
import type { ApiRequestOptions } from './api.types';
import { ApiError } from './api-error';
import { apiRequest } from './api-request';
import { refreshAccessToken } from './refresh-access-token';

function canRefresh(path: string) {
  const pathname = path.split('?')[0];
  return ![
    '/auth/login',
    '/auth/register',
    '/auth/password-reset',
    '/auth/refresh',
    '/auth/logout',
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export async function apiClient<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const token = getAccessToken();
  const generation = getSessionGeneration();
  try {
    return await apiRequest<T>(path, options);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      ['/auth/email-change/', '/auth/2fa/'].some((prefix) =>
        path.startsWith(prefix),
      ) &&
      error.message !== 'Unauthorized'
    )
      throw error;

    if (
      !(error instanceof ApiError) ||
      error.status !== 401 ||
      !token ||
      !canRefresh(path)
    )
      throw error;
    options.signal?.throwIfAborted();
    if (generation !== getSessionGeneration()) throw error;
    if (getAccessToken() === token)
      await refreshAccessToken(options.signal ?? undefined);
    options.signal?.throwIfAborted();
    if (generation !== getSessionGeneration() || !getAccessToken()) throw error;
    const retriedToken = getAccessToken();
    try {
      return await apiRequest<T>(path, options);
    } catch (retryError) {
      if (
        retryError instanceof ApiError &&
        retryError.status === 401 &&
        generation === getSessionGeneration() &&
        getAccessToken() === retriedToken
      )
        invalidateSession();
      throw retryError;
    }
  }
}
