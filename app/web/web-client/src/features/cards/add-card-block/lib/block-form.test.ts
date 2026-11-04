import { describe, expect, it } from 'vitest';

import { parseBlockForm } from './block-form';

function parse(type: string, data: Record<string, string>) {
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => form.set(key, value));
  return parseBlockForm(type, form);
}
describe('block form requests', () => {
  it('trims text and rejects empty or oversized text', () => {
    expect(parse('TEXT', { text: ' Hello ', variant: 'BODY' }).data).toEqual({
      type: 'TEXT',
      data: { text: 'Hello', variant: 'BODY' },
    });
    expect(parse('TEXT', { text: ' ', variant: 'BODY' }).success).toBe(false);
    expect(
      parse('TEXT', { text: 'a'.repeat(601), variant: 'HEADING' }).success,
    ).toBe(false);
  });
  it.each([
    ['URL', 'https://example.com'],
    ['EMAIL', 'a@example.com'],
    ['PHONE', '+123456789'],
  ])('accepts %s targets and rejects invalid ones', (buttonType, value) => {
    expect(parse('BUTTON', { buttonType, value, title: 'Test' }).success).toBe(
      true,
    );
    expect(
      parse('BUTTON', { buttonType, value: 'invalid', title: 'Test' }).success,
    ).toBe(false);
  });
  it('omits empty optional values and hidden email message', () => {
    const result = parse('BUTTON', {
      buttonType: 'URL',
      value: 'https://example.com',
      title: 'Test',
      subtitle: ' ',
      icon: '',
      message: 'hidden',
    });
    expect(result.success).toBe(true);
    expect(JSON.parse(JSON.stringify(result.data))).toEqual({
      type: 'BUTTON',
      data: { buttonType: 'URL', value: 'https://example.com', title: 'Test' },
    });
  });
  it('requires divider text only for LINE_WITH_TEXT', () => {
    expect(
      parse('DIVIDER', { variant: 'LINE_WITH_TEXT', text: ' ' }).success,
    ).toBe(false);
    expect(
      parse('DIVIDER', { variant: 'LINE_WITH_TEXT', text: ' Contacts ' }).data,
    ).toEqual({
      type: 'DIVIDER',
      data: { variant: 'LINE_WITH_TEXT', text: 'Contacts' },
    });
    expect(parse('DIVIDER', { variant: 'LINE', text: 'hidden' }).data).toEqual({
      type: 'DIVIDER',
      data: { variant: 'LINE' },
    });
  });
});
