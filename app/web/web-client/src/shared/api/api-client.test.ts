import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/config/env', () => ({ env: { apiUrl: 'http://api.test' } }));
import {
  getAccessToken,
  invalidateSession,
  setAccessToken,
  subscribeSessionInvalidation,
} from './access-token';
import { apiClient } from './api-client';
import { refreshAccessToken } from './refresh-access-token';

const json = (body: unknown, status = 200) => Response.json(body, { status });
const denied = () => json({ message: 'Unauthorized' }, 401);
const headers = (options?: RequestInit) => new Headers(options?.headers);
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
beforeEach(() => {
  setAccessToken('expired');
  vi.stubGlobal('document', { cookie: 'csrfToken=test-csrf' });
});
afterEach(() => vi.unstubAllGlobals());

describe('automatic session refresh', () => {
  it.each([
    ['/auth/email-change/start', 'Invalid current password'],
    ['/auth/email-change/confirm', 'Invalid or expired verification code'],
    ['/auth/2fa/enable/confirm', 'Invalid or expired verification code'],
  ])('keeps the session for business errors at %s', async (path, message) => {
    const fetch = vi.fn(async () => json({ message }, 401));
    vi.stubGlobal('fetch', fetch);
    await expect(apiClient(path, { method: 'POST' })).rejects.toMatchObject({
      status: 401,
      message,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBe('expired');
  });
  it('reuses a token refreshed before a delayed 401 arrives', async () => {
    const late = deferred<Response>();
    const fetch = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.endsWith('/auth/refresh')) return json({ accessToken: 'fresh' });
      if (headers(options).get('Authorization') === 'Bearer fresh')
        return json({});
      if (url.endsWith('/slow')) return late.promise;
      return denied();
    });
    vi.stubGlobal('fetch', fetch);
    const slow = apiClient('/slow');
    await apiClient('/cards');
    late.resolve(denied());
    await slow;
    expect(
      fetch.mock.calls.filter(([url]) => url.endsWith('/auth/refresh')),
    ).toHaveLength(1);
  });
  it('allows a new initialization consumer after StrictMode cleanup', async () => {
    setAccessToken(null);
    const pending = deferred<Response>();
    const fetch = vi.fn(() => pending.promise);
    vi.stubGlobal('fetch', fetch);
    const controller = new AbortController();
    const first = refreshAccessToken(controller.signal);
    const rejected = expect(first).rejects.toMatchObject({
      name: 'AbortError',
    });
    controller.abort();
    const second = refreshAccessToken(new AbortController().signal);
    await rejected;
    pending.resolve(json({ accessToken: 'fresh' }));
    await second;
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBe('fresh');
  });
  it('shares one refresh for concurrent 401s and retries with new Authorization', async () => {
    const pending = deferred<Response>();
    const fetch = vi.fn(async (url: string, options?: RequestInit) =>
      url.endsWith('/auth/refresh')
        ? pending.promise
        : headers(options).get('Authorization') === 'Bearer fresh'
          ? json({ ok: true })
          : denied(),
    );
    vi.stubGlobal('fetch', fetch);
    const first = apiClient('/cards');
    const second = apiClient('/cards/2');
    await vi.waitFor(() =>
      expect(
        fetch.mock.calls.filter(([url]) => url.endsWith('/auth/refresh')),
      ).toHaveLength(1),
    );
    pending.resolve(json({ accessToken: 'fresh' }));
    expect(await first).toEqual({ ok: true });
    await second;
    expect(fetch).toHaveBeenCalledTimes(5);
    const refreshOptions = fetch.mock.calls.find(([url]) =>
      url.endsWith('/auth/refresh'),
    )![1];
    expect(headers(refreshOptions).get('x-csrf-token')).toBe('test-csrf');
    expect(refreshOptions?.credentials).toBe('include');
  });

  it.each([401, 403])('invalidates once for refresh %s', async (status) => {
    const listener = vi.fn();
    const off = subscribeSessionInvalidation(listener);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/auth/refresh') ? json({}, status) : denied(),
      ),
    );
    await expect(apiClient('/cards')).rejects.toMatchObject({ status });
    expect(getAccessToken()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    off();
  });

  it('stops after one retry and invalidates a repeated 401', async () => {
    const fetch = vi.fn(async (url: string) =>
      url.endsWith('/auth/refresh') ? json({ accessToken: 'fresh' }) : denied(),
    );
    vi.stubGlobal('fetch', fetch);
    await expect(apiClient('/cards')).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(getAccessToken()).toBeNull();
  });

  it.each([
    '/auth/login',
    '/auth/register/start',
    '/auth/password-reset/start',
    '/auth/refresh',
    '/auth/logout',
  ])('does not refresh excluded %s', async (path) => {
    const fetch = vi.fn(async () => denied());
    vi.stubGlobal('fetch', fetch);
    await expect(apiClient(path, { method: 'POST' })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBe('expired');
  });
  it('does not refresh normal 403 or anonymous 401', async () => {
    const fetch = vi.fn(async () => json({}, 403));
    vi.stubGlobal('fetch', fetch);
    await expect(apiClient('/cards')).rejects.toMatchObject({ status: 403 });
    setAccessToken(null);
    fetch.mockImplementation(async () => denied());
    await expect(apiClient('/cards')).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it.each(['network', 'server'])(
    'keeps session after a temporary %s failure and allows the next refresh',
    async (mode) => {
      let fail = true;
      vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, options?: RequestInit) => {
          if (url.endsWith('/auth/refresh')) {
            if (fail) {
              if (mode === 'network') throw new TypeError('Failed to fetch');
              return json({}, 503);
            }
            return json({ accessToken: 'fresh' });
          }
          return headers(options).get('Authorization') === 'Bearer fresh'
            ? json({})
            : denied();
        }),
      );
      await expect(apiClient('/cards')).rejects.toBeDefined();
      expect(getAccessToken()).toBe('expired');
      fail = false;
      await apiClient('/cards');
      expect(getAccessToken()).toBe('fresh');
    },
  );
  it.each(['json', 'form'])(
    'replays PATCH %s body and signal',
    async (mode) => {
      const controller = new AbortController();
      const body = mode === 'json' ? { title: 'Name' } : new FormData();
      const fetch = vi.fn(async (url: string, options?: RequestInit) =>
        url.endsWith('/auth/refresh')
          ? json({ accessToken: 'fresh' })
          : headers(options).get('Authorization') === 'Bearer fresh'
            ? json({})
            : denied(),
      );
      vi.stubGlobal('fetch', fetch);
      await apiClient('/cards/1', {
        method: 'PATCH',
        body,
        signal: controller.signal,
      });
      const calls = fetch.mock.calls.filter(
        ([url]) => !url.endsWith('/auth/refresh'),
      );
      for (const [, options] of calls) {
        expect(options?.body).toEqual(
          mode === 'json' ? JSON.stringify(body) : body,
        );
        expect(options?.signal).toBe(controller.signal);
        expect(options?.method).toBe('PATCH');
      }
    },
  );
  it('does not replay a cancelled request while another consumer can finish', async () => {
    const pending = deferred<Response>();
    const controller = new AbortController();
    const fetch = vi.fn(async (url: string) =>
      url.endsWith('/auth/refresh') ? pending.promise : denied(),
    );
    vi.stubGlobal('fetch', fetch);
    const request = apiClient('/cards', { signal: controller.signal });
    const rejection = expect(request).rejects.toMatchObject({
      name: 'AbortError',
    });
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    const shared = refreshAccessToken();
    controller.abort();
    await rejection;
    pending.resolve(json({ accessToken: 'fresh' }));
    await shared;
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(getAccessToken()).toBe('fresh');
  });
  it.each(['logout', 'login'])(
    'ignores a late refresh after %s',
    async (mode) => {
      const pending = deferred<Response>();
      vi.stubGlobal(
        'fetch',
        vi.fn(() => pending.promise),
      );
      const refresh = refreshAccessToken();
      const rejection = expect(refresh).rejects.toMatchObject({
        name: 'AbortError',
      });
      if (mode === 'logout') invalidateSession();
      else setAccessToken('new-login');
      pending.resolve(json({ accessToken: 'stale' }));
      await rejection;
      expect(getAccessToken()).toBe(mode === 'logout' ? null : 'new-login');
    },
  );
  it('does not commit after the only initialization consumer was cancelled', async () => {
    setAccessToken(null);
    const pending = deferred<Response>();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => pending.promise),
    );
    const controller = new AbortController();
    const refresh = refreshAccessToken(controller.signal);
    const rejection = expect(refresh).rejects.toMatchObject({
      name: 'AbortError',
    });
    controller.abort();
    await rejection;
    pending.resolve(json({ accessToken: 'stale' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getAccessToken()).toBeNull();
  });
});
