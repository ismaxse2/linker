import { describe, expect, it } from '@jest/globals';
import { CardBlockType } from '../../generated/prisma/enums';
import { ButtonIcon, ButtonType } from '../entities/card-block-data.types';
import { CardBlockMapper } from './card-block.mapper';

describe('CardBlockMapper', () => {
  describe('toDomain', () => {
    it('maps a Prisma card block record to a domain entity', () => {
      const data = {
        buttonType: ButtonType.URL,
        title: 'Portfolio',
        subtitle: 'View my work',
        value: 'https://example.com',
        icon: ButtonIcon.LINK,
      };

      const record = {
        id: 'block-id',
        cardId: 'card-id',
        type: CardBlockType.BUTTON,
        position: 2,
        data,
      };

      const result = CardBlockMapper.toDomain(record);

      expect(result).toEqual({
        id: 'block-id',
        cardId: 'card-id',
        type: CardBlockType.BUTTON,
        position: 2,
        data,
      });
    });

    it('preserves the original data object', () => {
      const data = {
        text: 'About me',
        variant: 'BODY',
      };

      const result = CardBlockMapper.toDomain({
        id: 'block-id',
        cardId: 'card-id',
        type: CardBlockType.TEXT,
        position: 0,
        data,
      });

      expect(result.data).toBe(data);
    });
  });
});
