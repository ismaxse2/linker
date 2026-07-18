import { Card } from '../entities/card.entity';

export type CreateCardData = {
  publicId: string;
  userId: string;
  name: string;
};

export type UpdateCardData = {
  name?: string;
};

export interface UpdateCardProfileData {
  title?: string | null;
  subtitle?: string | null;
}

export interface UpdateCardAvatarData {
  avatarKey: string | null;
}

export abstract class CardsRepository {
  abstract countByUserId(userId: string): Promise<number>;
  abstract findAllByUserId(userId: string): Promise<Card[]>;
  abstract findByPublicId(publicId: string): Promise<Card | null>;
  abstract findById(id: string): Promise<Card | null>;
  abstract create(data: CreateCardData): Promise<Card>;
  abstract update(id: string, data: UpdateCardData): Promise<Card | null>;
  abstract updateProfile(
    id: string,
    data: UpdateCardProfileData,
  ): Promise<Card | null>;
  abstract updateAvatar(
    id: string,
    data: UpdateCardAvatarData,
  ): Promise<Card | null>;
  abstract delete(id: string): Promise<boolean>;
}
