import { beforeEach, describe, expect, it } from '@jest/globals';
import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import sharp from 'sharp';

import { ImageProcessorService } from './image-processor.service';

describe('ImageProcessorService', () => {
  let service: ImageProcessorService;

  beforeEach(() => {
    service = new ImageProcessorService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('converts an image to 512x512 WebP', async () => {
    const input = await sharp({
      create: {
        width: 800,
        height: 600,
        channels: 3,
        background: {
          r: 100,
          g: 150,
          b: 200,
        },
      },
    })
      .png()
      .toBuffer();

    const result = await service.processAvatar(input);
    const metadata = await sharp(result.buffer).metadata();

    expect(result.mimeType).toBe('image/webp');
    expect(result.extension).toBe('webp');
    expect(result.width).toBe(512);
    expect(result.height).toBe(512);
    expect(result.size).toBe(result.buffer.length);

    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBe(512);
    expect(metadata.height).toBe(512);
  });

  it('rejects an empty file', async () => {
    await expect(service.processAvatar(Buffer.alloc(0))).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects a file larger than 10 MB', async () => {
    const input = Buffer.alloc(10 * 1024 * 1024 + 1);

    await expect(service.processAvatar(input)).rejects.toThrow(
      PayloadTooLargeException,
    );
  });

  it('rejects invalid image data', async () => {
    const input = Buffer.from('this is not an image');

    await expect(service.processAvatar(input)).rejects.toThrow(
      BadRequestException,
    );
  });
});
