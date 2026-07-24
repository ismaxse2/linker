import { describe, expect, it } from '@jest/globals';
import { validate } from 'class-validator';

import { ButtonType } from '../entities/card-block-data.types';
import { IsValidButtonMessage } from './is-valid-button-message.validator';

class TestDto {
  buttonType?: ButtonType;

  @IsValidButtonMessage()
  message?: unknown;
}

describe('IsValidButtonMessage', () => {
  async function validateMessage(
    buttonType: ButtonType | undefined,
    message?: unknown,
  ) {
    const dto = new TestDto();
    dto.buttonType = buttonType;
    dto.message = message;

    return validate(dto);
  }

  describe('EMAIL button', () => {
    it('accepts an undefined message', async () => {
      const errors = await validateMessage(ButtonType.EMAIL);

      expect(errors).toHaveLength(0);
    });

    it('accepts a null message', async () => {
      const errors = await validateMessage(ButtonType.EMAIL, null);

      expect(errors).toHaveLength(0);
    });

    it('accepts a non-empty string', async () => {
      const errors = await validateMessage(ButtonType.EMAIL, 'Hello');

      expect(errors).toHaveLength(0);
    });

    it('accepts a message containing exactly 1000 characters', async () => {
      const errors = await validateMessage(ButtonType.EMAIL, 'a'.repeat(1000));

      expect(errors).toHaveLength(0);
    });

    it('rejects an empty string', async () => {
      const errors = await validateMessage(ButtonType.EMAIL, '');

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toEqual({
        isValidButtonMessage:
          'message must contain between 1 and 1000 characters',
      });
    });

    it('rejects a message longer than 1000 characters', async () => {
      const errors = await validateMessage(ButtonType.EMAIL, 'a'.repeat(1001));

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toEqual({
        isValidButtonMessage:
          'message must contain between 1 and 1000 characters',
      });
    });

    it('rejects a non-string message', async () => {
      const errors = await validateMessage(ButtonType.EMAIL, 123);

      expect(errors).toHaveLength(1);
    });
  });

  describe('non-EMAIL button', () => {
    it.each([ButtonType.URL, ButtonType.PHONE])(
      'accepts an undefined message for %s',
      async (buttonType) => {
        const errors = await validateMessage(buttonType);

        expect(errors).toHaveLength(0);
      },
    );

    it.each([ButtonType.URL, ButtonType.PHONE])(
      'accepts a null message for %s',
      async (buttonType) => {
        const errors = await validateMessage(buttonType, null);

        expect(errors).toHaveLength(0);
      },
    );

    it.each([ButtonType.URL, ButtonType.PHONE])(
      'rejects a message for %s',
      async (buttonType) => {
        const errors = await validateMessage(buttonType, 'Hello');

        expect(errors).toHaveLength(1);
        expect(errors[0].constraints).toEqual({
          isValidButtonMessage: 'message is only allowed for email buttons',
        });
      },
    );

    it('rejects a message when buttonType is missing', async () => {
      const errors = await validateMessage(undefined, 'Hello');

      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toEqual({
        isValidButtonMessage: 'message is only allowed for email buttons',
      });
    });
  });
});
