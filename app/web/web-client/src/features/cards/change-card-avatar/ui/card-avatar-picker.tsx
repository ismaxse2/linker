'use client';

import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';

import { AvatarCropDialog } from './avatar-crop-dialog';

type AvatarPickerProps = {
  value?: File;
  avatarUrl?: string | null;
  disabled?: boolean;
  maxSize?: number;
  onChange: (file?: File) => void;
  onError: (message?: string) => void;
};

const DEFAULT_MAX_SIZE = 5 * 1024 * 1024;

export function CardAvatarPicker({
  value,
  avatarUrl,
  disabled = false,
  maxSize = DEFAULT_MAX_SIZE,
  onChange,
  onError,
}: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sourceImage, setSourceImage] = useState<File>();

  const previewUrl = useMemo(() => {
    if (!value) {
      return undefined;
    }

    return URL.createObjectURL(value);
  }, [value]);

  const imageUrl = previewUrl ?? avatarUrl;

  const sourceImageUrl = useMemo(() => {
    if (!sourceImage) {
      return undefined;
    }

    return URL.createObjectURL(sourceImage);
  }, [sourceImage]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      if (sourceImageUrl) {
        URL.revokeObjectURL(sourceImageUrl);
      }
    };
  }, [sourceImageUrl]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];

    event.target.value = '';

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      onError('Select an image file.');
      return;
    }

    if (file.size > maxSize) {
      const maxSizeInMb = Math.round(maxSize / 1024 / 1024);

      onError(`The image must be smaller than ${maxSizeInMb} MB.`);
      return;
    }

    onError(undefined);
    setSourceImage(file);
  }

  function handleCropApply(file: File): void {
    onChange(file);
    onError(undefined);
    setSourceImage(undefined);
  }

  function handleCropCancel(): void {
    setSourceImage(undefined);
  }

  function handleRemove(): void {
    onChange(undefined);
    onError(undefined);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  return (
    <>
      <div className="flex justify-center">
        <div className="relative">
          <input
            ref={fileInputRef}
            id="card-avatar"
            name="avatar"
            type="file"
            accept="image/*"
            disabled={disabled}
            className="sr-only"
            onChange={handleFileChange}
          />

          <button
            type="button"
            disabled={disabled}
            aria-label={
              imageUrl ? 'Change profile image' : 'Choose profile image'
            }
            className={[
              'group relative flex size-32 items-center justify-center',
              'overflow-hidden rounded-full border',
              'border-[var(--input-border)] bg-[var(--otp-background)]',
              'transition hover:border-[var(--input-border-focus)]',
              'focus-visible:outline-2 focus-visible:outline-offset-2',
              'focus-visible:outline-[var(--input-border-focus)]',
              'disabled:cursor-not-allowed disabled:opacity-60',
            ].join(' ')}
            onClick={() => {
              fileInputRef.current?.click();
            }}
          >
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="" className="size-full object-cover" />
            ) : (
              <span className="px-3 text-center text-xs text-[var(--text-muted)]">
                Add photo
              </span>
            )}

            <span
              aria-hidden="true"
              className={[
                'absolute inset-0 flex cursor-pointer items-center justify-center',
                'bg-black/40 text-xs font-medium text-white',
                'opacity-0 transition group-hover:opacity-100',
                'group-focus-visible:opacity-100',
              ].join(' ')}
            ></span>
          </button>

          {imageUrl ? (
            <button
              type="button"
              disabled={disabled}
              aria-label="Remove profile image"
              className={[
                'absolute -top-0 -right-0 flex size-7 cursor-pointer',
                'items-center justify-center rounded-full border',
                'border-[var(--input-border)] bg-[var(--input-background)]',
                'text-base leading-none text-[var(--text-primary)] shadow-sm',
                'transition hover:bg-[var(--button-secondary-background-hover)]',
                'focus-visible:outline-2 focus-visible:outline-offset-2',
                'focus-visible:outline-[var(--input-border-focus)]',
                'disabled:cursor-not-allowed disabled:opacity-60',
              ].join(' ')}
              onClick={handleRemove}
            >
              <span aria-hidden="true">
                <X className="size-4" />
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {sourceImageUrl ? (
        <AvatarCropDialog
          imageUrl={sourceImageUrl}
          onCancel={handleCropCancel}
          onApply={handleCropApply}
        />
      ) : null}
    </>
  );
}
