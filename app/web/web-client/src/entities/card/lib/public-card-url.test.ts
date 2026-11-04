import { expect, it } from 'vitest';

import { publicCardUrl } from './public-card-url';
it('uses publicId and browser origin', () =>
  expect(publicCardUrl('public-123', 'http://localhost:3001')).toBe(
    'http://localhost:3001/c/public-123',
  ));
it('uses the configured origin without its path', () =>
  expect(
    publicCardUrl(
      'abc',
      'http://localhost:3001',
      'https://cards.example.com/base',
    ),
  ).toBe('https://cards.example.com/c/abc'));
