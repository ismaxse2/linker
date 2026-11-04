'use client';
import { useRef, useState } from 'react';

import { ApiError } from '@/shared/api';

export function useSecurityRequest() {
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [expired, setExpired] = useState(false);
  async function run(task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(undefined);
    setExpired(false);
    try {
      await task();
    } catch (error) {
      setExpired(
        error instanceof ApiError &&
          /challenge.*(expired|invalid)|session.*expired/i.test(error.message),
      );
      setError(
        error instanceof ApiError
          ? error.status === 429
            ? 'Too many attempts. Please wait before trying again.'
            : error.message
          : 'Request failed. Please try again.',
      );
      throw error;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return { busy, error, expired, run };
}
