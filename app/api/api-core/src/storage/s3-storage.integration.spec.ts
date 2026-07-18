import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { ConfigService } from '@nestjs/config';
import { S3Client } from '@aws-sdk/client-s3';

import { S3StorageService } from './s3-storage.service';

describe('S3StorageService integration', () => {
  let client: S3Client;
  let service: S3StorageService;

  const key = `tests/${crypto.randomUUID()}.txt`;

  beforeAll(() => {
    const configService = new ConfigService({
      S3_ENDPOINT: process.env.S3_ENDPOINT,
      S3_REGION: process.env.S3_REGION,
      S3_ACCESS_KEY: process.env.S3_ACCESS_KEY,
      S3_SECRET_KEY: process.env.S3_SECRET_KEY,
      S3_BUCKET: process.env.S3_BUCKET,
      S3_FORCE_PATH_STYLE: process.env.S3_FORCE_PATH_STYLE,
    });

    client = new S3Client({
      endpoint: configService.getOrThrow<string>('S3_ENDPOINT'),
      region: configService.get<string>('S3_REGION', 'us-east-1'),
      forcePathStyle:
        configService.get<string>('S3_FORCE_PATH_STYLE') === 'true',
      credentials: {
        accessKeyId: configService.getOrThrow<string>('S3_ACCESS_KEY'),
        secretAccessKey: configService.getOrThrow<string>('S3_SECRET_KEY'),
      },
    });

    service = new S3StorageService(client, configService);
  });

  afterAll(async () => {
    await service.remove(key);
    client.destroy();
  });

  it('uploads a file to MinIO', async () => {
    const result = await service.upload({
      key,
      buffer: Buffer.from('integration test'),
      contentType: 'text/plain',
    });

    expect(result).toEqual({ key });
  });
});
