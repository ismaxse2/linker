import { describe, expect, it } from '@jest/globals';
import { CardBlockType } from '../../generated/prisma/enums';
import { TextBlockVariant } from '../../card-blocks/entities/card-block-data.types';
import { Card, CardWithBlocks } from '../entities/card.entity';
import { CardMapper } from './card.mapper';

describe('CardMapper', () => {
  const createdAt = new Date('2026-07-24T10:00:00.000Z');

  const card: Card = {
    id: 'card-id',
    publicId: 'public-id',
    userId: 'user-id',
    name: 'My card',
    title: 'John Doe',
    subtitle: 'Backend developer',
    avatarKey: 'avatars/card-id.webp',
    createdAt,
  };

  describe('toResponse', () => {
    it('maps a card to a response DTO', () => {
      const result = CardMapper.toResponse(
        card,
        'http://localhost:9000/linker/avatar.webp',
      );

      expect(result).toEqual({
        id: 'card-id',
        publicId: 'public-id',
        name: 'My card',
        title: 'John Doe',
        subtitle: 'Backend developer',
        avatarUrl: 'http://localhost:9000/linker/avatar.webp',
        createdAt,
      });
    });

    it('uses null as the default avatar URL', () => {
      const result = CardMapper.toResponse(card);

      expect(result.avatarUrl).toBeNull();
    });

    it('does not expose userId or avatarKey', () => {
      const result = CardMapper.toResponse(card);

      expect(result).not.toHaveProperty('userId');
      expect(result).not.toHaveProperty('avatarKey');
    });
  });

  describe('toPublicResponse', () => {
    it('maps a card with blocks to a public response DTO', () => {
      const cardWithBlocks: CardWithBlocks = {
        ...card,
        blocks: [
          {
            id: 'block-id',
            cardId: 'card-id',
            type: CardBlockType.TEXT,
            position: 0,
            data: {
              text: 'About me',
              variant: TextBlockVariant.BODY,
            },
          },
        ],
      };

      const result = CardMapper.toPublicResponse(
        cardWithBlocks,
        'http://localhost:9000/linker/avatar.webp',
      );

      expect(result).toEqual({
        publicId: 'public-id',
        name: 'My card',
        title: 'John Doe',
        subtitle: 'Backend developer',
        avatarUrl: 'http://localhost:9000/linker/avatar.webp',
        createdAt,
        blocks: [
          {
            type: CardBlockType.TEXT,
            position: 0,
            data: {
              text: 'About me',
              variant: TextBlockVariant.BODY,
            },
          },
        ],
      });
    });

    it('uses null as the default avatar URL', () => {
      const result = CardMapper.toPublicResponse({
        ...card,
        blocks: [],
      });

      expect(result.avatarUrl).toBeNull();
    });

    it('does not expose private card and block identifiers', () => {
      const result = CardMapper.toPublicResponse({
        ...card,
        blocks: [
          {
            id: 'block-id',
            cardId: 'card-id',
            type: CardBlockType.TEXT,
            position: 0,
            data: {
              text: 'About me',
              variant: TextBlockVariant.BODY,
            },
          },
        ],
      });

      expect(result).not.toHaveProperty('id');
      expect(result).not.toHaveProperty('userId');
      expect(result).not.toHaveProperty('avatarKey');
      expect(result.blocks[0]).not.toHaveProperty('id');
      expect(result.blocks[0]).not.toHaveProperty('cardId');
    });
  });
});
