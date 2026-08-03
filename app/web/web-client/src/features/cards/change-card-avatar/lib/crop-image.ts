type PixelCrop = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load image'));
    image.src = source;
  });
}

export async function cropImage(
  imageSource: string,
  crop: PixelCrop,
): Promise<File> {
  const image = await loadImage(imageSource);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas is not supported');
  }

  const outputSize = 512;

  canvas.width = outputSize;
  canvas.height = outputSize;

  context.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    outputSize,
    outputSize,
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
          return;
        }

        reject(new Error('Failed to crop image'));
      },
      'image/jpeg',
      0.9,
    );
  });

  return new File([blob], 'avatar.jpg', {
    type: 'image/jpeg',
  });
}
