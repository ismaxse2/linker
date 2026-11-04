let accessToken: string | null = null;
let generation = 0;
const listeners = new Set<() => void>();

export function getSessionGeneration(): number {
  return generation;
}

export function subscribeSessionInvalidation(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function invalidateSession(): void {
  setAccessToken(null);
  listeners.forEach((listener) => listener());
}

export function commitRefreshedToken(
  token: string,
  expectedGeneration: number,
): boolean {
  if (generation !== expectedGeneration) return false;
  accessToken = token;
  return true;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  generation += 1;
  accessToken = token;
}
