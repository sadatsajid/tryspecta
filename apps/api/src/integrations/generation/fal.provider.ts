import { Injectable } from '@nestjs/common';
import { readFalApiKey, readFalEndpointUrl } from '../../config/try-on-env';
import {
  GenerationProviderError,
  type ITryOnGenerationService,
  type TryOnGenerationInput,
  type TryOnGenerationResult,
} from './generation.types';
import { providerFetch, readProviderBody } from './provider-fetch';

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
  content_type?: string;
}

const PROVIDER_NAME = 'fal';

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

async function downloadImage(
  url: string,
): Promise<{ buffer: Buffer; mimeType: string | null }> {
  const response = await providerFetch(PROVIDER_NAME, url, { method: 'GET' });
  const buffer = await readProviderBody(PROVIDER_NAME, async () =>
    Buffer.from(await response.arrayBuffer()),
  );

  return {
    buffer,
    mimeType:
      response.headers.get('content-type')?.split(';')[0]?.trim() || null,
  };
}

/**
 * Calls a FAL endpoint. Takes the endpoint explicitly so the provider
 * evaluation can compare several endpoints with the production request shape.
 *
 * @internal Used by the provider evaluation (src/eval).
 */
export async function generateWithFal(
  endpointUrl: string,
  input: TryOnGenerationInput,
): Promise<TryOnGenerationResult> {
  const startedAt = Date.now();
  const response = await providerFetch(PROVIDER_NAME, endpointUrl, {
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
  });

  const payload = await readProviderBody(
    PROVIDER_NAME,
    () => response.json() as Promise<FalResponse>,
  );
  const firstImage = extractFirstImage(payload);

  let resultBuffer: Buffer | null = null;
  let resultMimeType: string | null = firstImage?.content_type ?? null;
  if (firstImage?.base64) {
    resultBuffer = Buffer.from(firstImage.base64, 'base64');
  } else if (firstImage?.b64_json) {
    resultBuffer = Buffer.from(firstImage.b64_json, 'base64');
  } else if (firstImage?.url) {
    const downloaded = await downloadImage(firstImage.url);
    resultBuffer = downloaded.buffer;
    resultMimeType = downloaded.mimeType ?? resultMimeType;
  }

  if (!resultBuffer) {
    throw new GenerationProviderError(
      PROVIDER_NAME,
      'refused',
      'completed without an image payload',
    );
  }

  return {
    providerJobId:
      (payload as { request_id?: string }).request_id ?? input.jobId,
    latencyMs: Date.now() - startedAt,
    resultBuffer,
    resultMimeType,
  };
}

@Injectable()
export class FalProvider implements ITryOnGenerationService {
  readonly name = PROVIDER_NAME;

  get model(): string {
    return readFalEndpointUrl();
  }

  generate(input: TryOnGenerationInput): Promise<TryOnGenerationResult> {
    return generateWithFal(readFalEndpointUrl(), input);
  }
}
