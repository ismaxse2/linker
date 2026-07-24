import { Injectable } from '@nestjs/common';

import {
  Prisma,
  CardBlock as PrismaCardBlock,
} from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CardBlockData } from '../entities/card-block-data.types';
import { CardBlock } from '../entities/card-block.entity';
import { CardBlockMapper } from '../mappers/card-block.mapper';
import {
  CardBlocksRepository,
  CreateCardBlockData,
} from './card-blocks.repository';

@Injectable()
export class PrismaCardBlocksRepository extends CardBlocksRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async createAtEnd(
    data: CreateCardBlockData,
    maxBlocks: number,
  ): Promise<CardBlock | null> {
    return this.prisma.$transaction(async (transaction) => {
      await this.lockCard(transaction, data.cardId);

      const blocksCount = await transaction.cardBlock.count({
        where: {
          cardId: data.cardId,
        },
      });

      if (blocksCount >= maxBlocks) {
        return null;
      }

      const positionAggregate = await transaction.cardBlock.aggregate({
        where: {
          cardId: data.cardId,
        },
        _max: {
          position: true,
        },
      });

      const position =
        positionAggregate._max.position === null
          ? 0
          : positionAggregate._max.position + 1;

      const block = await transaction.cardBlock.create({
        data: {
          cardId: data.cardId,
          type: data.type,
          position,
          data: data.data as unknown as Prisma.InputJsonValue,
        },
      });

      return CardBlockMapper.toDomain(block);
    });
  }

  async findByCardId(cardId: string): Promise<CardBlock[]> {
    const blocks = await this.prisma.cardBlock.findMany({
      where: {
        cardId,
      },
      orderBy: {
        position: 'asc',
      },
    });

    return blocks.map((block) => CardBlockMapper.toDomain(block));
  }

  async findById(id: string): Promise<CardBlock | null> {
    const block = await this.prisma.cardBlock.findUnique({
      where: {
        id,
      },
    });

    return block ? CardBlockMapper.toDomain(block) : null;
  }

  async update(id: string, data: CardBlockData): Promise<CardBlock | null> {
    try {
      const block = await this.prisma.cardBlock.update({
        where: {
          id,
        },
        data: {
          data: data as unknown as Prisma.InputJsonValue,
        },
      });

      return CardBlockMapper.toDomain(block);
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }

      throw error;
    }
  }

  async removeAndNormalize(cardId: string, blockId: string): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      await this.lockCard(transaction, cardId);

      const block = await transaction.cardBlock.findFirst({
        where: {
          id: blockId,
          cardId,
        },
      });

      if (!block) {
        return false;
      }

      await transaction.cardBlock.delete({
        where: {
          id: blockId,
        },
      });

      const remainingBlocks = await transaction.cardBlock.findMany({
        where: {
          cardId,
        },
        orderBy: {
          position: 'asc',
        },
      });

      await this.rewritePositions(transaction, remainingBlocks);

      return true;
    });
  }

  async move(
    cardId: string,
    blockId: string,
    position: number,
  ): Promise<CardBlock | null> {
    return this.prisma.$transaction(async (transaction) => {
      await this.lockCard(transaction, cardId);

      const blocks = await transaction.cardBlock.findMany({
        where: {
          cardId,
        },
        orderBy: {
          position: 'asc',
        },
      });

      const currentIndex = blocks.findIndex((block) => block.id === blockId);

      if (currentIndex === -1) {
        return null;
      }

      const [movedBlock] = blocks.splice(currentIndex, 1);
      const targetPosition = Math.min(position, blocks.length);

      blocks.splice(targetPosition, 0, movedBlock);

      await this.rewritePositions(transaction, blocks);

      const updatedBlock = await transaction.cardBlock.findUnique({
        where: {
          id: blockId,
        },
      });

      return updatedBlock ? CardBlockMapper.toDomain(updatedBlock) : null;
    });
  }

  private async lockCard(
    transaction: Prisma.TransactionClient,
    cardId: string,
  ): Promise<void> {
    await transaction.$executeRaw`
      SELECT pg_advisory_xact_lock(
        hashtextextended(${cardId}, 0)
      )
    `;
  }

  private async rewritePositions(
    transaction: Prisma.TransactionClient,
    blocks: PrismaCardBlock[],
  ): Promise<void> {
    for (const [index, block] of blocks.entries()) {
      await transaction.cardBlock.update({
        where: {
          id: block.id,
        },
        data: {
          position: -(index + 1),
        },
      });
    }

    for (const [index, block] of blocks.entries()) {
      await transaction.cardBlock.update({
        where: {
          id: block.id,
        },
        data: {
          position: index,
        },
      });
    }
  }
}
