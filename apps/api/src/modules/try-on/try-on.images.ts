import sharp from 'sharp';
import { TryOnSystemError } from './try-on.errors';

const SOURCE_IMAGE_MAX_DIMENSION = 1600;
const SOURCE_IMAGE_QUALITY = 88;
const RESULT_MIN_DIMENSION = 256;

const RESULT_FORMAT_TO_MIME: Record<string, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export const NORMALIZED_SOURCE_MIME_TYPE = 'image/webp';

/**
 * The exact image every saved try-on photo is stored as, and therefore what
 * the generation provider receives. Shared with the provider evaluation so it
 * measures what production sends.
 */
export function normalizeSourceImage(
  buffer: Buffer,
): Promise<{ data: Buffer; info: sharp.OutputInfo }> {
  return sharp(buffer)
    .rotate()
    .resize({
      width: SOURCE_IMAGE_MAX_DIMENSION,
      height: SOURCE_IMAGE_MAX_DIMENSION,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: SOURCE_IMAGE_QUALITY })
    .toBuffer({ resolveWithObject: true });
}

/**
 * Confirms a provider returned a decodable image of a usable size and returns
 * its real content type, regardless of what the provider claimed.
 */
export async function detectResultMimeType(
  buffer: Buffer,
  reportedMimeType: string | null,
): Promise<string> {
  let format: string | undefined;
  let width = 0;
  let height = 0;
  try {
    const metadata = await sharp(buffer).metadata();
    format = metadata.format;
    width = metadata.width ?? 0;
    height = metadata.height ?? 0;
  } catch (error) {
    throw new TryOnSystemError(
      'invalid_output',
      true,
      `result is not a decodable image (reported ${reportedMimeType ?? 'unknown'}): ${error instanceof Error ? error.message : 'unknown'}`,
    );
  }

  const mimeType = format ? RESULT_FORMAT_TO_MIME[format] : undefined;
  if (!mimeType) {
    throw new TryOnSystemError(
      'invalid_output',
      true,
      `unsupported result format ${format ?? 'unknown'}`,
    );
  }

  if (width < RESULT_MIN_DIMENSION || height < RESULT_MIN_DIMENSION) {
    throw new TryOnSystemError(
      'invalid_output',
      true,
      `result too small (${width}x${height})`,
    );
  }

  return mimeType;
}
