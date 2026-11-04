import { afterEach, expect, it, vi } from 'vitest';

import { getLastOpenedCard, rememberCard } from './last-opened-card';
afterEach(() => vi.unstubAllGlobals());
it('remembers cards separately for each user and ignores deleted cards', () => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    setItem: (key: string, value: string) => data.set(key, value),
    getItem: (key: string) => data.get(key) ?? null,
  });
  const cards = [{ id: 'new' }, { id: 'old' }];
  rememberCard('a', 'old');
  expect(getLastOpenedCard('a', cards)).toBe('old');
  expect(getLastOpenedCard('b', cards)).toBe('new');
  expect(getLastOpenedCard('a', [{ id: 'new' }])).toBe('new');
  expect(getLastOpenedCard('a', [])).toBeUndefined();
});
it('keeps navigation working when storage is blocked', () => {
  vi.stubGlobal('localStorage', {
    setItem: () => {
      throw new Error();
    },
    getItem: () => {
      throw new Error();
    },
  });
  expect(() => rememberCard('a', 'old')).not.toThrow();
  expect(getLastOpenedCard('a', [{ id: 'new' }])).toBe('new');
});
