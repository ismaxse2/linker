import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

import {
  CardBlocksRepository,
  CreateCardBlockData,
} from './card-blocks.repository';
import { CardBlock } from '../entities/card-block.entity';
import { CardBlockData } from '../entities/card-block-data.types';

@Injectable()
export class InMemoryCardBlocksRepository extends CardBlocksRepository {
  private readonly blocks: CardBlock[] = [];

  async create(data: CreateCardBlockData): Promise<CardBlock> {
    const block: CardBlock = {
      id: randomUUID(),
      cardId: data.cardId,
      type: data.type,
      position: data.position,
      data: data.data,
    };

    this.blocks.push(block);

    return block;
  }

  async findByCardId(cardId: string): Promise<CardBlock[]> {
    return this.blocks
      .filter((block) => block.cardId === cardId)
      .sort((a, b) => a.position - b.position);
  }

  async findById(id: string): Promise<CardBlock | null> {
    return this.blocks.find((block) => block.id === id) ?? null;
  }

  async update(id: string, data: CardBlockData): Promise<CardBlock | null> {
    const block = this.blocks.find((item) => item.id === id);

    if (!block) {
      return null;
    }

    block.data = data;

    return block;
  }

  async remove(id: string): Promise<boolean> {
    const index = this.blocks.findIndex((block) => block.id === id);

    if (index === -1) {
      return false;
    }

    this.blocks.splice(index, 1);

    return true;
  }

  async normalizePositions(cardId: string): Promise<void> {
    const blocks = await this.findByCardId(cardId);

    blocks.forEach((block, index) => {
      block.position = index;
    });
  }

  async move(
    cardId: string,
    blockId: string,
    position: number,
  ): Promise<CardBlock | null> {
    const blocks = await this.findByCardId(cardId);
    const currentIndex = blocks.findIndex((block) => block.id === blockId);

    if (currentIndex === -1) {
      return null;
    }

    const [movedBlock] = blocks.splice(currentIndex, 1);

    const targetPosition = Math.min(position, blocks.length);

    blocks.splice(targetPosition, 0, movedBlock);

    blocks.forEach((block, index) => {
      block.position = index;
    });

    return movedBlock;
  }
}
