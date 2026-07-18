import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { Card } from '../entities/card.entity';
import {
  CardsRepository,
  CreateCardData,
  UpdateCardAvatarData,
  UpdateCardData,
  UpdateCardProfileData,
} from './cards.repository';
import { Prisma } from '../../generated/prisma/client';

@Injectable()
export class PrismaCardsRepository extends CardsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async countByUserId(userId: string): Promise<number> {
    return this.prisma.card.count({
      where: {
        userId,
      },
    });
  }

  async findAllByUserId(userId: string): Promise<Card[]> {
    return this.prisma.card.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findByPublicId(publicId: string): Promise<Card | null> {
    return this.prisma.card.findUnique({
      where: {
        publicId,
      },
    });
  }

  async findById(id: string): Promise<Card | null> {
    return this.prisma.card.findUnique({
      where: {
        id,
      },
    });
  }

  async create(data: CreateCardData): Promise<Card> {
    return this.prisma.card.create({
      data: {
        publicId: data.publicId,
        userId: data.userId,
        name: data.name,
      },
    });
  }

  async update(id: string, data: UpdateCardData): Promise<Card | null> {
    try {
      return await this.prisma.card.update({
        where: {
          id,
        },
        data: {
          name: data.name,
        },
      });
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

  async updateProfile(
    id: string,
    data: UpdateCardProfileData,
  ): Promise<Card | null> {
    try {
      return await this.prisma.card.update({
        where: {
          id,
        },
        data: {
          title: data.title,
          subtitle: data.subtitle,
        },
      });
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

  async updateAvatar(
    id: string,
    data: UpdateCardAvatarData,
  ): Promise<Card | null> {
    try {
      return await this.prisma.card.update({
        where: {
          id,
        },
        data: {
          avatarKey: data.avatarKey,
        },
      });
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

  async delete(id: string): Promise<boolean> {
    try {
      await this.prisma.card.delete({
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
}
