import { Injectable } from '@nestjs/common';

import { randomUUID } from 'node:crypto';
import {
  CardsRepository,
  CreateCardData,
  UpdateCardAvatarData,
  UpdateCardData,
  UpdateCardProfileData,
} from './cards.repository';
import { Card } from '../entities/card.entity';

@Injectable()
export class InMemoryCardsRepository extends CardsRepository {
  private readonly cards: Card[] = [];

  async countByUserId(userId: string): Promise<number> {
    return this.cards.filter((card) => card.userId === userId).length;
  }

  async findAllByUserId(userId: string): Promise<Card[]> {
    return this.cards
      .filter((card) => card.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async findByPublicId(publicId: string): Promise<Card | null> {
    return this.cards.find((card) => card.publicId === publicId) ?? null;
  }

  async findById(id: string): Promise<Card | null> {
    return this.cards.find((card) => card.id === id) ?? null;
  }

  async create(data: CreateCardData): Promise<Card> {
    const card: Card = {
      id: randomUUID(),
      publicId: data.publicId,
      userId: data.userId,
      name: data.name,
      title: null,
      subtitle: null,
      avatarKey: null,
      createdAt: new Date(),
    };

    this.cards.push(card);

    return card;
  }

  async update(id: string, data: UpdateCardData): Promise<Card | null> {
    const card = await this.findById(id);
    if (!card) {
      return null;
    }
    Object.assign(card, data);
    return card;
  }

  async updateProfile(
    id: string,
    data: UpdateCardProfileData,
  ): Promise<Card | null> {
    const card = this.cards.find((item) => item.id === id);

    if (!card) {
      return null;
    }

    if (data.title !== undefined) {
      card.title = data.title;
    }

    if (data.subtitle !== undefined) {
      card.subtitle = data.subtitle;
    }

    return card;
  }

  async updateAvatar(
    id: string,
    data: UpdateCardAvatarData,
  ): Promise<Card | null> {
    const card = this.cards.find((item) => item.id === id);

    if (!card) {
      return null;
    }

    card.avatarKey = data.avatarKey;

    return card;
  }

  async delete(id: string): Promise<boolean> {
    const index = this.cards.findIndex((card) => card.id === id);
    if (index === -1) {
      return false;
    }
    this.cards.splice(index, 1);
    return true;
  }
}
