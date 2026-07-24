import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { CardBlockData } from '../entities/card-block-data.types';
import { CardBlock } from '../entities/card-block.entity';
import {
  CardBlocksRepository,
  CreateCardBlockData,
} from './card-blocks.repository';

@Injectable()
export class InMemoryCardBlocksRepository extends CardBlocksRepository {
  private readonly blocks: CardBlock[] = [];

  createAtEnd(
    data: CreateCardBlockData,
    maxBlocks: number,
  ): Promise<CardBlock | null> {
    const cardBlocks = this.blocks.filter(
      (block) => block.cardId === data.cardId,
    );

    if (cardBlocks.length >= maxBlocks) {
      return Promise.resolve(null);
    }

    const position =
      cardBlocks.length === 0
        ? 0
        : Math.max(...cardBlocks.map((block) => block.position)) + 1;

    const block: CardBlock = {
      id: randomUUID(),
      cardId: data.cardId,
      type: data.type,
      position,
      data: data.data,
    };

    this.blocks.push(block);

    return Promise.resolve(block);
  }

  findByCardId(cardId: string): Promise<CardBlock[]> {
    const blocks = this.blocks
      .filter((block) => block.cardId === cardId)
      .sort((a, b) => a.position - b.position);

    return Promise.resolve(blocks);
  }

  findById(id: string): Promise<CardBlock | null> {
    const block = this.blocks.find((item) => item.id === id) ?? null;

    return Promise.resolve(block);
  }

  update(id: string, data: CardBlockData): Promise<CardBlock | null> {
    const block = this.blocks.find((item) => item.id === id);

    if (!block) {
      return Promise.resolve(null);
    }

    block.data = data;

    return Promise.resolve(block);
  }

  async removeAndNormalize(cardId: string, blockId: string): Promise<boolean> {
    const index = this.blocks.findIndex(
      (block) => block.id === blockId && block.cardId === cardId,
    );

    if (index === -1) {
      return false;
    }

    this.blocks.splice(index, 1);

    const cardBlocks = await this.findByCardId(cardId);

    cardBlocks.forEach((block, position) => {
      block.position = position;
    });

    return true;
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
