import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { readFalApiKey, readFalEndpointUrl } from '../../config/try-on-env';
import type {
  ITryOnGenerationService,
  TryOnGenerationInput,
  TryOnGenerationResult,
} from './generation.types';

type FalResponse =
  | {
      request_id?: string;
      image?: FalImagePayload;
      images?: FalImagePayload[];
    }
  | Record<string, unknown>;

interface FalImagePayload {
  url?: string;
  b64_json?: string;
  base64?: string;
}

function extractFirstImage(payload: FalResponse): FalImagePayload | null {
  if (
    'image' in payload &&
    payload.image &&
    typeof payload.image === 'object'
  ) {
    return payload.image as FalImagePayload;
  }

  if (
    'images' in payload &&
    Array.isArray(payload.images) &&
    payload.images[0]
  ) {
    return payload.images[0] as FalImagePayload;
  }

  return null;
}

async function downloadImage(url: string): Promise<Buffer> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new InternalServerErrorException(
      'fal.ai returned an unreadable image URL',
    );
  }

  return Buffer.from(await response.arrayBuffer());
}

@Injectable()
export class FalProvider implements ITryOnGenerationService {
  readonly name = 'fal';

  async generate(input: TryOnGenerationInput): Promise<TryOnGenerationResult> {
    const startedAt = Date.now();
    const response = await fetch(readFalEndpointUrl(), {
      method: 'POST',
      headers: {
        authorization: `Key ${readFalApiKey()}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        prompt: input.prompt,
        sourceImage: {
          mimeType: input.sourceImage.mimeType,
          data: input.sourceImage.buffer.toString('base64'),
        },
        productImage: {
          mimeType: input.productImage.mimeType,
          data: input.productImage.buffer.toString('base64'),
        },
        sync_mode: true,
      }),
      cache: 'no-store',
    });

    if (!response.ok) {
      const body = await response.text();
      throw new InternalServerErrorException(
        `fal.ai generation failed: ${body || response.statusText}`,
      );
    }

    const payload = (await response.json()) as FalResponse;
    const firstImage = extractFirstImage(payload);

    let resultBuffer: Buffer | null = null;
    if (firstImage?.base64) {
      resultBuffer = Buffer.from(firstImage.base64, 'base64');
    } else if (firstImage?.b64_json) {
      resultBuffer = Buffer.from(firstImage.b64_json, 'base64');
    } else if (firstImage?.url) {
      resultBuffer = await downloadImage(firstImage.url);
    }

    if (!resultBuffer) {
      throw new InternalServerErrorException(
        'fal.ai generation completed without an image payload',
      );
    }

    return {
      providerJobId:
        (payload as { request_id?: string }).request_id ?? input.jobId,
      latencyMs: Date.now() - startedAt,
      resultBuffer,
    };
  }
}
