/**
 * Compresses an image file or canvas capture to keep IndexedDB nimble on mid-range Android devices.
 */
export async function compressImageToBlob(
  source: File | Blob | HTMLVideoElement,
  maxDimension = 1600,
  quality = 0.84
): Promise<Blob> {
  if (source instanceof HTMLVideoElement) {
    const vw = source.videoWidth || 1280;
    const vh = source.videoHeight || 720;
    const scale = Math.min(1, maxDimension / Math.max(vw, vh));
    const width = Math.max(1, Math.round(vw * scale));
    const height = Math.max(1, Math.round(vh * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context for photo capture.');
    }
    ctx.drawImage(source, 0, 0, width, height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to encode captured photo.'));
        },
        'image/jpeg',
        quality
      );
    });
  }

  // File / Blob path
  const bitmapUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid or unsupported image file.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(
      1,
      maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const outMime =
      source.type === 'image/png'
        ? 'image/png'
        : source.type === 'image/webp'
        ? 'image/webp'
        : 'image/jpeg';

    // If PNG/WebP already fits within maxDimension and is reasonably sized, keep original bytes & transparency intact
    if (
      (outMime === 'image/png' || outMime === 'image/webp') &&
      scale === 1 &&
      source.size <= 1_500_000
    ) {
      return source;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return source;
    ctx.drawImage(img, 0, 0, width, height);

    return await new Promise<Blob>((resolve) => {
      canvas.toBlob(
        (blob) => resolve(blob ?? source),
        outMime,
        outMime === 'image/png' ? undefined : quality
      );
    });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function getImageDimensions(
  blob: Blob
): Promise<{ width: number; height: number } | null> {
  if (!blob.type.startsWith('image/')) return null;
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          width: img.naturalWidth || 1,
          height: img.naturalHeight || 1,
        });
      img.onerror = () => reject(new Error('Failed to measure image.'));
      img.src = url;
    });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function computeAdaptiveImageCardHeight(
  cardWidth: number,
  imgWidth: number,
  imgHeight: number,
  extraChromeHeight: number,
  minHeight = 200,
  maxHeight = 560
): number {
  const innerWidth = Math.max(180, cardWidth - 28);
  const renderedImgHeight = Math.round(innerWidth * (imgHeight / Math.max(1, imgWidth)));
  return Math.max(
    minHeight,
    Math.min(maxHeight, renderedImgHeight + extraChromeHeight)
  );
}

export function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') {
    return 'audio/webm';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}
