import { describe, expect, it } from '@jest/globals';
import { TransformFnParams } from 'class-transformer';

import { trimString } from './trim-string.transform';

describe('trimString', () => {
  function createParams(value: unknown): TransformFnParams {
    return {
      value,
      key: 'field',
      obj: {},
      type: 0,
      options: {},
    };
  }

  it('removes whitespace from both ends of a string', () => {
    expect(trimString(createParams('  hello world  '))).toBe('hello world');
  });

  it('preserves whitespace inside a string', () => {
    expect(trimString(createParams('  hello   world  '))).toBe('hello   world');
  });

  it('returns an empty string after trimming whitespace-only input', () => {
    expect(trimString(createParams('   '))).toBe('');
  });

  it.each([undefined, null, 123, true, { value: ' test ' }, [' test ']])(
    'returns a non-string value without changes: %p',
    (value) => {
      expect(trimString(createParams(value))).toBe(value);
    },
  );
});
