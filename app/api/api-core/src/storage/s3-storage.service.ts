import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { S3_CLIENT } from './s3-client.provider';
import { StorageService } from './storage.service';
import { StoredFile, UploadFileInput } from './storage.types';

@Injectable()
export class S3StorageService extends StorageService {
  private readonly bucket: string;
  private readonly endpoint: string;

  constructor(
    @Inject(S3_CLIENT)
    private readonly client: S3Client,
    private readonly configService: ConfigService,
  ) {
    super();

    this.endpoint = this.configService.getOrThrow<string>('S3_ENDPOINT');
    this.bucket = this.configService.getOrThrow<string>('S3_BUCKET');
  }

  async upload(input: UploadFileInput): Promise<StoredFile> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        Body: input.buffer,
        ContentType: input.contentType,
      }),
    );

    return { key: input.key };
  }

  async remove(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  getPublicUrl(key: string): string {
    const encodedKey = key.split('/').map(encodeURIComponent).join('/');

    return `${this.endpoint}/${this.bucket}/${encodedKey}`;
  }
}
