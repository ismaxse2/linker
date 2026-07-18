import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { Card } from '../entities/card.entity';
import {
  CardsRepository,
  CreateCardData,
  UpdateCardAvatarData,
  UpdateCardData,
  UpdateCardProfileData,
} from './cards.repository';

@Injectable()
export class InMemoryCardsRepository extends CardsRepository {
  private readonly cards: Card[] = [];

  countByUserId(userId: string): Promise<number> {
    const count = this.cards.filter((card) => card.userId === userId).length;

    return Promise.resolve(count);
  }

  findAllByUserId(userId: string): Promise<Card[]> {
    const cards = this.cards
      .filter((card) => card.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return Promise.resolve(cards);
  }

  findByPublicId(publicId: string): Promise<Card | null> {
    const card = this.cards.find((item) => item.publicId === publicId) ?? null;

    return Promise.resolve(card);
  }

  findById(id: string): Promise<Card | null> {
    const card = this.cards.find((item) => item.id === id) ?? null;

    return Promise.resolve(card);
  }

  create(data: CreateCardData): Promise<Card> {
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

    return Promise.resolve(card);
  }

  async update(id: string, data: UpdateCardData): Promise<Card | null> {
    const card = await this.findById(id);

    if (!card) {
      return null;
    }

    Object.assign(card, data);

    return card;
  }

  updateProfile(id: string, data: UpdateCardProfileData): Promise<Card | null> {
    const card = this.cards.find((item) => item.id === id);

    if (!card) {
      return Promise.resolve(null);
    }

    if (data.title !== undefined) {
      card.title = data.title;
    }

    if (data.subtitle !== undefined) {
      card.subtitle = data.subtitle;
    }

    return Promise.resolve(card);
  }

  updateAvatar(id: string, data: UpdateCardAvatarData): Promise<Card | null> {
    const card = this.cards.find((item) => item.id === id);

    if (!card) {
      return Promise.resolve(null);
    }

    card.avatarKey = data.avatarKey;

    return Promise.resolve(card);
  }

  delete(id: string): Promise<boolean> {
    const index = this.cards.findIndex((card) => card.id === id);

    if (index === -1) {
      return Promise.resolve(false);
    }

    this.cards.splice(index, 1);

    return Promise.resolve(true);
  }
}
