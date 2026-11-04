import { apiClient } from '@/shared/api';

import type { CardBlock, CreateCardBlockRequest } from '../model/types';

export function deleteCardBlock(
  cardId: string,
  blockId: string,
): Promise<void> {
  return apiClient<void>(`/cards/${cardId}/blocks/${blockId}`, {
    method: 'DELETE',
  });
}

export function getCardBlocks(cardId: string): Promise<CardBlock[]> {
  return apiClient<CardBlock[]>(`/cards/${cardId}/blocks`);
}
export function createCardBlock(
  cardId: string,
  body: CreateCardBlockRequest,
): Promise<CardBlock> {
  return apiClient<CardBlock>(`/cards/${cardId}/blocks`, {
    method: 'POST',
    body,
  });
}

export function updateCardBlock(
  cardId: string,
  blockId: string,
  body: CreateCardBlockRequest,
): Promise<CardBlock> {
  return apiClient<CardBlock>(`/cards/${cardId}/blocks/${blockId}`, {
    method: 'PATCH',
    body,
  });
}

export function updateCardBlockPosition(
  cardId: string,
  blockId: string,
  position: number,
): Promise<CardBlock> {
  return apiClient<CardBlock>(`/cards/${cardId}/blocks/${blockId}/position`, {
    method: 'PATCH',
    body: { position },
  });
}
