const key = (userId: string) => `linker:last-card:${userId}`;

export function rememberCard(userId: string, cardId: string): void {
  try {
    localStorage.setItem(key(userId), cardId);
  } catch {
    /* Storage may be unavailable. */
  }
}

export function getLastOpenedCard(
  userId: string,
  cards: { id: string }[],
): string | undefined {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(key(userId));
  } catch {
    /* Fall back to the first available card. */
  }
  return cards.find((card) => card.id === stored)?.id ?? cards[0]?.id;
}
