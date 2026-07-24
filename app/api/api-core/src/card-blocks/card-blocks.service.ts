import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CardsRepository } from '../cards/repositories/cards.repository';
import { CreateCardBlockDto } from './dto/create-card-block.dto';
import { UpdateCardBlockDto } from './dto/update-card-block.dto';
import { UpdateCardBlockPositionDto } from './dto/update-card-block-position.dto';
import { CardBlock } from './entities/card-block.entity';
import { CardBlocksRepository } from './repositories/card-blocks.repository';

const MAX_BLOCKS_PER_CARD = 50;

@Injectable()
export class CardBlocksService {
  constructor(
    private readonly cardBlocksRepository: CardBlocksRepository,
    private readonly cardsRepository: CardsRepository,
  ) {}

  async create(
    cardId: string,
    userId: string,
    dto: CreateCardBlockDto,
  ): Promise<CardBlock> {
    await this.ensureCardOwnership(cardId, userId);

    const block = await this.cardBlocksRepository.createAtEnd(
      {
        cardId,
        type: dto.type,
        data: dto.data,
      },
      MAX_BLOCKS_PER_CARD,
    );

    if (!block) {
      throw new ConflictException(
        'Card has reached the maximum number of blocks allowed',
      );
    }

    return block;
  }

  async findAll(cardId: string, userId: string): Promise<CardBlock[]> {
    await this.ensureCardOwnership(cardId, userId);

    return this.cardBlocksRepository.findByCardId(cardId);
  }

  async findOne(
    cardId: string,
    blockId: string,
    userId: string,
  ): Promise<CardBlock> {
    await this.ensureCardOwnership(cardId, userId);

    return this.findBlockInCard(cardId, blockId);
  }

  async update(
    cardId: string,
    blockId: string,
    userId: string,
    dto: UpdateCardBlockDto,
  ): Promise<CardBlock> {
    await this.ensureCardOwnership(cardId, userId);

    const block = await this.findBlockInCard(cardId, blockId);

    if (block.type !== dto.type) {
      throw new BadRequestException('Block type cannot be changed');
    }

    const updatedBlock = await this.cardBlocksRepository.update(
      blockId,
      dto.data,
    );

    if (!updatedBlock) {
      throw new NotFoundException('Block not found');
    }

    return updatedBlock;
  }

  async remove(cardId: string, blockId: string, userId: string): Promise<void> {
    await this.ensureCardOwnership(cardId, userId);

    const removed = await this.cardBlocksRepository.removeAndNormalize(
      cardId,
      blockId,
    );

    if (!removed) {
      throw new NotFoundException('Block not found');
    }
  }

  async updatePosition(
    cardId: string,
    blockId: string,
    userId: string,
    dto: UpdateCardBlockPositionDto,
  ): Promise<CardBlock> {
    await this.ensureCardOwnership(cardId, userId);

    const movedBlock = await this.cardBlocksRepository.move(
      cardId,
      blockId,
      dto.position,
    );

    if (!movedBlock) {
      throw new NotFoundException('Block not found');
    }

    return movedBlock;
  }

  private async ensureCardOwnership(
    cardId: string,
    userId: string,
  ): Promise<void> {
    const card = await this.cardsRepository.findById(cardId);

    if (!card || card.userId !== userId) {
      throw new NotFoundException('Card not found');
    }
  }

  private async findBlockInCard(
    cardId: string,
    blockId: string,
  ): Promise<CardBlock> {
    const block = await this.cardBlocksRepository.findById(blockId);

    if (!block || block.cardId !== cardId) {
      throw new NotFoundException('Block not found');
    }

    return block;
  }
}
