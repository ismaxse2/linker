import { apiClient } from '@/shared/api';

import type {
  Card,
  CreateCardRequest,
  UpdateCardProfileRequest,
} from '../model/card.types';

export function getCards(): Promise<Card[]> {
  return apiClient<Card[]>('/cards');
}

export function getCard(cardId: string): Promise<Card> {
  return apiClient<Card>(`/cards/${cardId}`);
}

export function createCard(data: CreateCardRequest): Promise<Card> {
  return apiClient<Card>('/cards', {
    method: 'POST',
    body: data,
  });
}

export function updateCardProfile(
  cardId: string,
  data: UpdateCardProfileRequest,
): Promise<Card> {
  return apiClient<Card>(`/cards/${cardId}/profile`, {
    method: 'PATCH',
    body: data,
  });
}

export function updateCardAvatar(cardId: string, file: File): Promise<Card> {
  const formData = new FormData();

  formData.append('file', file);

  return apiClient<Card>(`/cards/${cardId}/avatar`, {
    method: 'PATCH',
    body: formData,
  });
}
