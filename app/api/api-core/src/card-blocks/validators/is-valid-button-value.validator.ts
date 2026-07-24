import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

import { ButtonType } from '../entities/card-block-data.types';

const PHONE_PATTERN = /^\+?[0-9()\-\s]{7,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function IsValidButtonValue(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isValidButtonValue',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: {
        validate(value: unknown, arguments_: ValidationArguments): boolean {
          if (typeof value !== 'string') {
            return false;
          }

          const object = arguments_.object as {
            buttonType?: ButtonType;
          };

          switch (object.buttonType) {
            case ButtonType.EMAIL:
              return EMAIL_PATTERN.test(value);

            case ButtonType.URL:
              return isHttpUrl(value);

            case ButtonType.PHONE:
              return PHONE_PATTERN.test(value);

            default:
              return false;
          }
        },

        defaultMessage(arguments_: ValidationArguments): string {
          const object = arguments_.object as {
            buttonType?: ButtonType;
          };

          switch (object.buttonType) {
            case ButtonType.EMAIL:
              return 'value must be a valid email address';

            case ButtonType.URL:
              return 'value must be a valid HTTP or HTTPS URL';

            case ButtonType.PHONE:
              return 'value must be a valid phone number';

            default:
              return 'value is invalid for the selected button type';
          }
        },
      },
    });
  };
}
