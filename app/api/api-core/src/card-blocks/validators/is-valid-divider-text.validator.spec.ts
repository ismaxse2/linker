import { describe, expect, it } from '@jest/globals';
import { validate } from 'class-validator';

import { DividerBlockVariant } from '../entities/card-block-data.types';
import { IsValidDividerText } from './is-valid-divider-text.validator';

class TestDto {
  variant?: DividerBlockVariant;

  @IsValidDividerText()
  text?: unknown;
}

describe('IsValidDividerText', () => {
  async function validateText(
    variant: DividerBlockVariant | undefined,
    text?: unknown,
  ) {
    const dto = new TestDto();
    dto.variant = variant;
    dto.text = text;

    return validate(dto);
  }

  describe('LINE_WITH_TEXT divider', () => {
    it('accepts non-empty text', async () => {
      const errors = await validateText(
        DividerBlockVariant.LINE_WITH_TEXT,
        'Contacts',
      );

      expect(errors).toHaveLength(0);
    });

    it('accepts text containing exactly 80 characters', async () => {
      const errors = await validateText(
        DividerBlockVariant.LINE_WITH_TEXT,
        'a'.repeat(80),
      );

      expect(errors).toHaveLength(0);
    });

    it.each([undefined, null, '', 'a'.repeat(81), 123])(
      'rejects invalid text: %p',
      async (text) => {
        const errors = await validateText(
          DividerBlockVariant.LINE_WITH_TEXT,
          text,
        );

        expect(errors).toHaveLength(1);
        expect(errors[0].constraints).toEqual({
          isValidDividerText: 'text is required for LINE_WITH_TEXT divider',
        });
      },
    );
  });

  describe('divider without text', () => {
    it.each([DividerBlockVariant.LINE, DividerBlockVariant.SPACER])(
      'accepts undefined text for %s',
      async (variant) => {
        const errors = await validateText(variant);

        expect(errors).toHaveLength(0);
      },
    );

    it.each([DividerBlockVariant.LINE, DividerBlockVariant.SPACER])(
      'accepts null text for %s',
      async (variant) => {
        const errors = await validateText(variant, null);

        expect(errors).toHaveLength(0);
      },
    );

    it.each([DividerBlockVariant.LINE, DividerBlockVariant.SPACER])(
      'rejects text for %s',
      async (variant) => {
        const errors = await validateText(variant, 'Contacts');

        expect(errors).toHaveLength(1);
        expect(errors[0].constraints).toEqual({
          isValidDividerText: 'text is only allowed for LINE_WITH_TEXT divider',
        });
      },
    );

    it('rejects text when variant is missing', async () => {
      const errors = await validateText(undefined, 'Contacts');

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toEqual({
        isValidDividerText: 'text is only allowed for LINE_WITH_TEXT divider',
      });
    });
  });
});
