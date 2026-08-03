'use client';

import { useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';

import { cropImage } from '../lib/crop-image';

type AvatarCropDialogProps = {
  imageUrl: string;
  onCancel: () => void;
  onApply: (file: File) => void;
};

export function AvatarCropDialog({
  imageUrl,
  onCancel,
  onApply,
}: AvatarCropDialogProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area>();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string>();

  async function handleApply(): Promise<void> {
    if (!croppedAreaPixels) {
      return;
    }

    setError(undefined);
    setIsProcessing(true);

    try {
      const file = await cropImage(imageUrl, croppedAreaPixels);

      onApply(file);
    } catch {
      setError('Failed to crop the image.');
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white p-5">
        <h2
          id="crop-dialog-title"
          className="text-lg font-semibold text-[var(--text-primary)]"
        >
          Crop profile image
        </h2>

        <div className="relative mt-4 h-80 overflow-hidden rounded-xl bg-black">
          <Cropper
            image={imageUrl}
            crop={crop}
            zoom={zoom}
            aspect={1}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => {
              setCroppedAreaPixels(pixels);
            }}
          />
        </div>

        <label
          htmlFor="avatar-zoom"
          className="mt-5 block text-sm font-medium text-[var(--label-text)]"
        >
          Zoom
        </label>

        <input
          id="avatar-zoom"
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          className="mt-2 w-full"
          onChange={(event) => {
            setZoom(Number(event.target.value));
          }}
        />

        {error ? (
          <p
            role="alert"
            className="mt-3 text-sm text-[var(--field-error-text)]"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={isProcessing}
            className="rounded-lg px-4 py-2 text-sm font-medium text-[var(--button-secondary-text)] hover:bg-[var(--button-secondary-background-hover)] disabled:opacity-60"
            onClick={onCancel}
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isProcessing}
            className="rounded-lg bg-[var(--button-primary-background)] px-4 py-2 text-sm font-medium text-[var(--button-primary-text)] hover:bg-[var(--button-primary-background-hover)] disabled:opacity-60"
            onClick={() => void handleApply()}
          >
            {isProcessing ? 'Processing…' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  );
}
