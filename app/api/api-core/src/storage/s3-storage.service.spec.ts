import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';

import { S3StorageService } from './s3-storage.service';

describe('S3StorageService', () => {
  let service: S3StorageService;
  let client: jest.Mocked<S3Client>;

  beforeEach(() => {
    client = {
      send: jest.fn(),
    } as unknown as jest.Mocked<S3Client>;

    const configService = {
      getOrThrow: jest.fn((key: string) => {
        const values: Record<string, string> = {
          S3_ENDPOINT: 'http://localhost:9000',
          S3_BUCKET: 'linker',
        };

        return values[key];
      }),
    } as unknown as ConfigService;

    service = new S3StorageService(client, configService);
  });

  it('uploads a file', async () => {
    client.send.mockResolvedValue({} as never);

    const result = await service.upload({
      key: 'avatars/card-1/avatar.webp',
      buffer: Buffer.from('image'),
      contentType: 'image/webp',
    });

    expect(client.send).toHaveBeenCalledWith(expect.any(PutObjectCommand));

    expect(result).toEqual({
      key: 'avatars/card-1/avatar.webp',
    });
  });

  it('removes a file', async () => {
    client.send.mockResolvedValue({} as never);

    await service.remove('avatars/card-1/avatar.webp');

    expect(client.send).toHaveBeenCalledWith(expect.any(DeleteObjectCommand));
  });

  it('builds a public URL', () => {
    const url = service.getPublicUrl('avatars/card 1/avatar.webp');

    expect(url).toBe(
      'http://localhost:9000/linker/avatars/card%201/avatar.webp',
    );
  });
});
