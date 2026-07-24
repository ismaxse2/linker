import { describe, expect, it } from '@jest/globals';
import { validate } from 'class-validator';

import { ButtonType } from '../entities/card-block-data.types';
import { IsValidButtonValue } from './is-valid-button-value.validator';

class TestDto {
  buttonType?: ButtonType;

  @IsValidButtonValue()
  value?: unknown;
}

describe('IsValidButtonValue', () => {
  async function validateValue(
    buttonType: ButtonType | undefined,
    value: unknown,
  ) {
    const dto = new TestDto();
    dto.buttonType = buttonType;
    dto.value = value;

    return validate(dto);
  }

  describe('EMAIL button', () => {
    it.each([
      'user@example.com',
      'name.surname@example.com',
      'user+tag@example.co.uk',
    ])('accepts valid email: %s', async (value) => {
      const errors = await validateValue(ButtonType.EMAIL, value);

      expect(errors).toHaveLength(0);
    });

    it.each([
      '',
      'user',
      'user@',
      '@example.com',
      'user@example',
      'user @example.com',
    ])('rejects invalid email: %s', async (value) => {
      const errors = await validateValue(ButtonType.EMAIL, value);

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toEqual({
        isValidButtonValue: 'value must be a valid email address',
      });
    });
  });

  describe('URL button', () => {
    it.each([
      'http://example.com',
      'https://example.com',
      'https://example.com/path?query=value',
    ])('accepts valid HTTP URL: %s', async (value) => {
      const errors = await validateValue(ButtonType.URL, value);

      expect(errors).toHaveLength(0);
    });

    it.each([
      '',
      'example.com',
      'not-a-url',
      'ftp://example.com',
      'mailto:user@example.com',
    ])('rejects invalid HTTP URL: %s', async (value) => {
      const errors = await validateValue(ButtonType.URL, value);

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toEqual({
        isValidButtonValue: 'value must be a valid HTTP or HTTPS URL',
      });
    });
  });

  describe('PHONE button', () => {
    it.each([
      '+79991234567',
      '89991234567',
      '+7 (999) 123-45-67',
      '(999) 123-4567',
    ])('accepts valid phone number: %s', async (value) => {
      const errors = await validateValue(ButtonType.PHONE, value);

      expect(errors).toHaveLength(0);
    });

    it.each([
      '',
      '123',
      '+123456789012345678901',
      'phone-number',
      '+7 999 123 45 67 ext 10',
    ])('rejects invalid phone number: %s', async (value) => {
      const errors = await validateValue(ButtonType.PHONE, value);

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toEqual({
        isValidButtonValue: 'value must be a valid phone number',
      });
    });
  });

  it.each([undefined, null, 123, true, {}])(
    'rejects a non-string value: %p',
    async (value) => {
      const errors = await validateValue(ButtonType.EMAIL, value);

      expect(errors).toHaveLength(1);
    },
  );

  it('rejects a value when buttonType is missing', async () => {
    const errors = await validateValue(undefined, 'test');

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({
      isValidButtonValue: 'value is invalid for the selected button type',
    });
  });
});
