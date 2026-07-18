export interface UploadFileInput {
  key: string;
  buffer: Buffer;
  contentType: string;
}

export interface StoredFile {
  key: string;
}
