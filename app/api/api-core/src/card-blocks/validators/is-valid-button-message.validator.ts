import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

import { ButtonType } from '../entities/card-block-data.types';

export function IsValidButtonMessage(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isValidButtonMessage',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: {
        validate(value: unknown, arguments_: ValidationArguments): boolean {
          const object = arguments_.object as {
            buttonType?: ButtonType;
          };

          if (object.buttonType !== ButtonType.EMAIL) {
            return value === undefined || value === null;
          }

          if (value === undefined || value === null) {
            return true;
          }

          return (
            typeof value === 'string' &&
            value.length > 0 &&
            value.length <= 1000
          );
        },

        defaultMessage(arguments_: ValidationArguments): string {
          const object = arguments_.object as {
            buttonType?: ButtonType;
          };

          if (object.buttonType !== ButtonType.EMAIL) {
            return 'message is only allowed for email buttons';
          }

          return 'message must contain between 1 and 1000 characters';
        },
      },
    });
  };
}
