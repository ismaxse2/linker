import {
  commitRefreshedToken,
  getSessionGeneration,
  invalidateSession,
} from './access-token';
import { ApiError } from './api-error';
import { apiRequest } from './api-request';

type Flight = {
  generation: number;
  consumers: Set<AbortSignal | object>;
  promise: Promise<string>;
};
let flight: Flight | undefined;

export function refreshAccessToken(signal?: AbortSignal): Promise<string> {
  signal?.throwIfAborted();
  const generation = getSessionGeneration();
  const consumer = signal ?? {};
  if (!flight || flight.generation !== generation) {
    const current: Flight = {
      generation,
      consumers: new Set(),
      promise: Promise.resolve(''),
    };
    const isCurrent = () =>
      getSessionGeneration() === generation &&
      [...current.consumers].some(
        (item) => !(item instanceof AbortSignal) || !item.aborted,
      );
    current.promise = apiRequest<{ accessToken: string }>('/auth/refresh', {
      method: 'POST',
    })
      .then((response) => {
        if (
          !isCurrent() ||
          !commitRefreshedToken(response.accessToken, generation)
        )
          throw new DOMException(
            'Session changed or request cancelled',
            'AbortError',
          );
        return response.accessToken;
      })
      .catch((error) => {
        if (
          isCurrent() &&
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        )
          invalidateSession();
        throw error;
      })
      .finally(() => {
        if (flight === current) flight = undefined;
      });
    flight = current;
  }
  const current = flight;
  current.consumers.add(consumer);
  return new Promise<string>((resolve, reject) => {
    const abort = () =>
      reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
    signal?.addEventListener('abort', abort, { once: true });
    current.promise
      .then(resolve, reject)
      .finally(() => signal?.removeEventListener('abort', abort));
  }).finally(() => {
    current.consumers.delete(consumer);
  });
}
