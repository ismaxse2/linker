import {
  BadRequestException,
  Injectable,
  PayloadTooLargeException,
} from '@nestjs/common';
import sharp from 'sharp';

import { ProcessedImage } from './image-processing.types';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const AVATAR_SIZE = 512;

const SUPPORTED_FORMATS = new Set(['jpeg', 'png', 'webp', 'heif', 'avif']);

@Injectable()
export class ImageProcessorService {
  async processAvatar(input: Buffer): Promise<ProcessedImage> {
    if (!input.length) {
      throw new BadRequestException('Image file is empty');
    }

    if (input.length > MAX_FILE_SIZE) {
      throw new PayloadTooLargeException('Image file must not exceed 10 MB');
    }

    let image: sharp.Sharp;
    let metadata: sharp.Metadata;

    try {
      image = sharp(input, {
        failOn: 'error',
        limitInputPixels: 100_000_000,
      });

      metadata = await image.metadata();
    } catch {
      throw new BadRequestException('Invalid or unsupported image');
    }

    if (!metadata.format || !SUPPORTED_FORMATS.has(metadata.format)) {
      throw new BadRequestException('Unsupported image format');
    }

    try {
      const buffer = await image
        .rotate()
        .resize(AVATAR_SIZE, AVATAR_SIZE, {
          fit: 'cover',
          position: 'centre',
        })
        .webp({
          quality: 82,
        })
        .toBuffer();

      return {
        buffer,
        mimeType: 'image/webp',
        extension: 'webp',
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        size: buffer.length,
      };
    } catch {
      throw new BadRequestException('Failed to process image');
    }
  }
}
