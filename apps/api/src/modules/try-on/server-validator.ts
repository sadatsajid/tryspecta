import { Injectable } from '@nestjs/common';
import sharp from 'sharp';

interface ValidationResult {
  ok: true;
  mimeType: string;
  width: number;
  height: number;
}

function detectMimeType(buffer: Buffer): string | null {
  if (buffer.length >= 4) {
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }

    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return 'image/png';
    }
  }

  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

@Injectable()
export class ServerValidatorService {
  async validate(buffer: Buffer): Promise<ValidationResult> {
    const mimeType = detectMimeType(buffer);
    if (!mimeType) {
      throw new Error('Use a JPG, PNG, or WebP image.');
    }

    const metadata = await sharp(buffer).metadata();
    const width = metadata.width ?? 0;
    const height = metadata.height ?? 0;

    if (width < 800 || height < 800) {
      throw new Error('Upload a clearer photo at least 800px wide and tall.');
    }

    const aspectRatio = width / height;
    if (aspectRatio < 0.5 || aspectRatio > 2) {
      throw new Error(
        'Use a portrait or near-square photo for more reliable results.',
      );
    }

    return {
      ok: true,
      mimeType,
      width,
      height,
    };
  }
}
