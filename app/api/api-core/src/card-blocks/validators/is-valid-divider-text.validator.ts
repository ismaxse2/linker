import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

import { DividerBlockVariant } from '../entities/card-block-data.types';

export function IsValidDividerText(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isValidDividerText',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: validationOptions,
      validator: {
        validate(value: unknown, arguments_: ValidationArguments): boolean {
          const object = arguments_.object as {
            variant?: DividerBlockVariant;
          };

          if (object.variant === DividerBlockVariant.LINE_WITH_TEXT) {
            return (
              typeof value === 'string' &&
              value.length > 0 &&
              value.length <= 80
            );
          }

          return value === undefined || value === null;
        },

        defaultMessage(arguments_: ValidationArguments): string {
          const object = arguments_.object as {
            variant?: DividerBlockVariant;
          };

          if (object.variant === DividerBlockVariant.LINE_WITH_TEXT) {
            return 'text is required for LINE_WITH_TEXT divider';
          }

          return 'text is only allowed for LINE_WITH_TEXT divider';
        },
      },
    });
  };
}
