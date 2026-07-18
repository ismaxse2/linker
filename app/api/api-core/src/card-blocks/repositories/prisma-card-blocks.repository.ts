import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';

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

  async create(data: CreateCardBlockData): Promise<CardBlock> {
    const block = await this.prisma.cardBlock.create({
      data: {
        cardId: data.cardId,
        type: data.type,
        position: data.position,
        data: data.data as unknown as Prisma.InputJsonValue,
      },
    });

    return CardBlockMapper.toDomain(block);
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

  async remove(id: string): Promise<boolean> {
    try {
      await this.prisma.cardBlock.delete({
        where: {
          id,
        },
      });

      return true;
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return false;
      }

      throw error;
    }
  }

  async normalizePositions(cardId: string): Promise<void> {
    const blocks = await this.prisma.cardBlock.findMany({
      where: {
        cardId,
      },
      orderBy: {
        position: 'asc',
      },
    });

    await this.prisma.$transaction(
      blocks.map((block, index) =>
        this.prisma.cardBlock.update({
          where: {
            id: block.id,
          },
          data: {
            position: index,
          },
        }),
      ),
    );
  }

  async move(
    cardId: string,
    blockId: string,
    position: number,
  ): Promise<CardBlock | null> {
    const blocks = await this.prisma.cardBlock.findMany({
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

    const updatedBlocks = await this.prisma.$transaction(
      blocks.map((block, index) =>
        this.prisma.cardBlock.update({
          where: {
            id: block.id,
          },
          data: {
            position: index,
          },
        }),
      ),
    );

    const updatedMovedBlock = updatedBlocks.find(
      (block) => block.id === blockId,
    );

    return updatedMovedBlock
      ? CardBlockMapper.toDomain(updatedMovedBlock)
      : null;
  }
}
