import { Module } from '@nestjs/common';

import { S3StorageService } from './s3-storage.service';
import { StorageService } from './storage.service';
import { s3ClientProvider } from './s3-client.provider';

@Module({
  providers: [
    s3ClientProvider,
    {
      provide: StorageService,
      useClass: S3StorageService,
    },
  ],
  exports: [StorageService],
})
export class StorageModule {}
