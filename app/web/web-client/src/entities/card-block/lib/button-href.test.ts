import { expect, it } from 'vitest';

import { buttonHref } from './button-href';
it('only allows HTTP and HTTPS URLs', () => {
  expect(
    buttonHref({ buttonType: 'URL', title: '', value: 'https://example.com' }),
  ).toBe('https://example.com/');
  expect(
    buttonHref({ buttonType: 'URL', title: '', value: 'javascript:alert(1)' }),
  ).toBeUndefined();
});
it('encodes email body and normalizes phone numbers', () => {
  expect(
    buttonHref({
      buttonType: 'EMAIL',
      title: '',
      value: 'a@example.com',
      message: 'Hello & welcome\nNext line',
    }),
  ).toBe('mailto:a%40example.com?body=Hello%20%26%20welcome%0ANext%20line');
  expect(
    buttonHref({ buttonType: 'PHONE', title: '', value: '+1 (234) 567-89' }),
  ).toBe('tel:+123456789');
});
