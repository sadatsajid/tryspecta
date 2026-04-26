'use client';

export interface ClientValidationResult {
  ok: boolean;
  error?: string;
}

interface FaceDetectorFace {
  boundingBox: DOMRectReadOnly;
}

interface FaceDetectorInstance {
  detect(image: CanvasImageSource): Promise<FaceDetectorFace[]>;
}

interface FaceDetectorConstructor {
  new (options?: { fastMode?: boolean; maxDetectedFaces?: number }): FaceDetectorInstance;
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;

function readImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('We could not read that image.'));
    };
    image.src = objectUrl;
  });
}

function getFaceDetector(): FaceDetectorConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const candidate = (window as Window & { FaceDetector?: unknown }).FaceDetector;
  return typeof candidate === 'function' ? (candidate as FaceDetectorConstructor) : null;
}

async function validateFaceCount(image: HTMLImageElement): Promise<ClientValidationResult> {
  const FaceDetectorCtor = getFaceDetector();
  if (!FaceDetectorCtor) {
    return { ok: true };
  }

  try {
    const detector = new FaceDetectorCtor({
      fastMode: true,
      maxDetectedFaces: 2,
    });
    const faces = await detector.detect(image);

    if (faces.length === 0) {
      return {
        ok: false,
        error: 'No face was detected. Use a clear front-facing photo.',
      };
    }

    if (faces.length > 1) {
      return {
        ok: false,
        error: 'Use a photo with exactly one face.',
      };
    }
  } catch {
    return { ok: true };
  }

  return { ok: true };
}

export async function validateTryOnPhoto(file: File): Promise<ClientValidationResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Use a JPG, PNG, or WebP image.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      error: 'Keep the image under 8 MB so the upload stays quick.',
    };
  }

  const image = await readImage(file);
  if (image.naturalWidth < 800 || image.naturalHeight < 800) {
    return {
      ok: false,
      error: 'Use a photo at least 800px wide and tall.',
    };
  }

  const aspectRatio = image.naturalWidth / image.naturalHeight;
  if (aspectRatio < 0.5 || aspectRatio > 2) {
    return {
      ok: false,
      error: 'Use a portrait or near-square photo for best results.',
    };
  }

  return validateFaceCount(image);
}
