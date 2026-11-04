import { apiClient } from '@/shared/api';

export function renameCard(
  cardId: string,
  body: { name: string },
): Promise<Card> {
  return apiClient<Card>(`/cards/${cardId}`, { method: 'PATCH', body });
}

export function deleteCard(cardId: string): Promise<void> {
  return apiClient<void>(`/cards/${cardId}`, { method: 'DELETE' });
}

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

export function deleteCardAvatar(cardId: string): Promise<Card> {
  return apiClient<Card>(`/cards/${cardId}/avatar`, {
    method: 'DELETE',
  });
}
