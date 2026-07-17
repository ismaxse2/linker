import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCardBlockDto } from './dto/create-card-block.dto';
import { UpdateCardBlockDto } from './dto/update-card-block.dto';
import { CardBlocksRepository } from './repositories/card-blocks.repository';
import { CardsRepository } from '../cards/repositories/cards.repository';
import { CardBlock } from './entities/card-block.entity';
import { UpdateCardBlockPositionDto } from './dto/update-card-block-position.dto';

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
    const card = await this.cardsRepository.findById(cardId);

    if (!card || card.userId !== userId) {
      throw new NotFoundException('Card not found');
    }

    const blocks = await this.cardBlocksRepository.findByCardId(cardId);
    const position = blocks.length;

    return this.cardBlocksRepository.create({
      cardId,
      type: dto.type,
      position,
      data: dto.data,
    });
  }

  async findAll(cardId: string, userId: string): Promise<CardBlock[]> {
    const card = await this.cardsRepository.findById(cardId);

    if (!card || card.userId !== userId) {
      throw new NotFoundException('Card not found');
    }

    return this.cardBlocksRepository.findByCardId(cardId);
  }

  async findOne(
    cardId: string,
    blockId: string,
    userId: string,
  ): Promise<CardBlock> {
    const card = await this.cardsRepository.findById(cardId);

    if (!card || card.userId !== userId) {
      throw new NotFoundException('Card not found');
    }

    const block = await this.cardBlocksRepository.findById(blockId);

    if (!block || block.cardId !== cardId) {
      throw new NotFoundException('Block not found');
    }

    return block;
  }

  async update(
    cardId: string,
    blockId: string,
    userId: string,
    dto: UpdateCardBlockDto,
  ): Promise<CardBlock> {
    const card = await this.cardsRepository.findById(cardId);

    if (!card || card.userId !== userId) {
      throw new NotFoundException('Card not found');
    }

    const block = await this.cardBlocksRepository.findById(blockId);

    if (!block || block.cardId !== cardId) {
      throw new NotFoundException('Block not found');
    }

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
    const card = await this.cardsRepository.findById(cardId);

    if (!card || card.userId !== userId) {
      throw new NotFoundException('Card not found');
    }

    const block = await this.cardBlocksRepository.findById(blockId);

    if (!block || block.cardId !== cardId) {
      throw new NotFoundException('Block not found');
    }

    const removed = await this.cardBlocksRepository.remove(blockId);

    if (!removed) {
      throw new NotFoundException('Block not found');
    }

    await this.cardBlocksRepository.normalizePositions(cardId);
  }

  async updatePosition(
    cardId: string,
    blockId: string,
    userId: string,
    dto: UpdateCardBlockPositionDto,
  ): Promise<CardBlock> {
    const card = await this.cardsRepository.findById(cardId);

    if (!card || card.userId !== userId) {
      throw new NotFoundException('Card not found');
    }

    const block = await this.cardBlocksRepository.findById(blockId);

    if (!block || block.cardId !== cardId) {
      throw new NotFoundException('Block not found');
    }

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
}
