import { env } from '@/shared/config/env';

import { getAccessToken } from './access-token';
import type { ApiErrorResponse, ApiRequestOptions } from './api.types';
import { ApiError } from './api-error';
import { getCookie } from './get-cookie';

const csrfProtectedPaths = ['/auth/refresh', '/auth/logout'];

function getErrorMessage(
  response: ApiErrorResponse | null,
  fallback: string,
): string {
  if (!response?.message) {
    return fallback;
  }

  if (Array.isArray(response.message)) {
    return response.message.join(', ');
  }

  return response.message;
}

function shouldAttachCsrfToken(path: string, method: string): boolean {
  return (
    method !== 'GET' &&
    method !== 'HEAD' &&
    csrfProtectedPaths.some((protectedPath) => path.startsWith(protectedPath))
  );
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type');

  if (!contentType?.includes('application/json')) {
    return response.text();
  }

  return response.json();
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const method = options.method?.toUpperCase() ?? 'GET';
  const hasBody = options.body !== undefined;
  const accessToken = getAccessToken();

  if (hasBody && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  headers.set('Accept', 'application/json');

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  if (shouldAttachCsrfToken(path, method)) {
    const csrfToken = getCookie('csrfToken');

    if (csrfToken) {
      headers.set('x-csrf-token', csrfToken);
    }
  }

  const response = await fetch(`${env.apiUrl}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
    body:
      options.body instanceof FormData
        ? options.body
        : hasBody
          ? JSON.stringify(options.body)
          : undefined,
  });

  const responseBody = await parseResponseBody(response);

  if (!response.ok) {
    const errorResponse =
      typeof responseBody === 'object' && responseBody !== null
        ? (responseBody as ApiErrorResponse)
        : null;

    throw new ApiError(
      getErrorMessage(errorResponse, response.statusText),
      response.status,
      responseBody,
    );
  }

  return responseBody as T;
}
