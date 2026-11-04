export function publicCardUrl(
  publicId: string,
  browserOrigin: string,
  configuredUrl?: string,
): string {
  const origin = new URL(configuredUrl || browserOrigin).origin;
  return `${origin}/c/${encodeURIComponent(publicId)}`;
}
