import { StoredFile, UploadFileInput } from './storage.types';

export abstract class StorageService {
  abstract upload(input: UploadFileInput): Promise<StoredFile>;

  abstract remove(key: string): Promise<void>;

  abstract getPublicUrl(key: string): string;
}
