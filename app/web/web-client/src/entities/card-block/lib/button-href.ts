import type { CreateCardBlockRequest } from '../model/types';
export function buttonHref(
  data: Extract<CreateCardBlockRequest, { type: 'BUTTON' }>['data'],
): string | undefined {
  if (data.buttonType === 'EMAIL')
    return `mailto:${encodeURIComponent(data.value)}${data.message ? `?body=${encodeURIComponent(data.message)}` : ''}`;
  if (data.buttonType === 'PHONE')
    return `tel:${data.value.replace(/[^+0-9]/g, '')}`;
  try {
    const url = new URL(data.value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
