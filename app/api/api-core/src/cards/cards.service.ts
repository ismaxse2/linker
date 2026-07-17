import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { CardsRepository } from './repositories/cards.repository';
import { Card, CardWithBlocks } from './entities/card.entity';
import { randomBytes } from 'node:crypto';
import { CardBlocksRepository } from '../card-blocks/repositories/card-blocks.repository';

const MAX_CARDS_PER_USER = 3;

@Injectable()
export class CardsService {
  constructor(
    private readonly cardsRepository: CardsRepository,
    private readonly cardBlocksRepository: CardBlocksRepository,
  ) {}

  async create(userId: string, createCardDto: CreateCardDto): Promise<Card> {
    const cardsCount = await this.cardsRepository.countByUserId(userId);

    if (cardsCount >= MAX_CARDS_PER_USER) {
      throw new ConflictException(
        'User has reached the maximum number of cards allowed',
      );
    }

    const publicId = randomBytes(9).toString('base64url');

    return this.cardsRepository.create({
      publicId,
      userId,
      name: createCardDto.name,
    });
  }

  async findAll(userId: string): Promise<Card[]> {
    return this.cardsRepository.findAllByUserId(userId);
  }

  async findOne(userId: string, id: string): Promise<Card> {
    const card = await this.findById(id);

    if (card.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to view this card',
      );
    }

    return card;
  }

  async findByPublicId(publicId: string): Promise<CardWithBlocks> {
    const card = await this.cardsRepository.findByPublicId(publicId);

    if (!card) {
      throw new NotFoundException('Card not found');
    }

    const blocks = await this.cardBlocksRepository.findByCardId(card.id);

    return {
      ...card,
      blocks,
    };
  }

  async findById(id: string): Promise<Card> {
    const card = await this.cardsRepository.findById(id);

    if (!card) {
      throw new NotFoundException('Card not found');
    }

    return card;
  }

  async update(
    userId: string,
    id: string,
    updateCardDto: UpdateCardDto,
  ): Promise<Card> {
    const card = await this.findById(id);

    if (card.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this card',
      );
    }

    const updatedCard = await this.cardsRepository.update(id, {
      name: updateCardDto.name,
    });

    if (!updatedCard) {
      throw new NotFoundException('Card not found');
    }

    return updatedCard;
  }

  async remove(userId: string, id: string): Promise<void> {
    const card = await this.findById(id);

    if (card.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to remove this card',
      );
    }

    const deleted = await this.cardsRepository.delete(id);

    if (!deleted) {
      throw new NotFoundException('Card not found');
    }
  }
}
