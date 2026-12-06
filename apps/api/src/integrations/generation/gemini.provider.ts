import { Injectable } from '@nestjs/common';
import { readGeminiApiKey, readGeminiModel } from '../../config/try-on-env';
import {
  GenerationProviderError,
  type ITryOnGenerationService,
  type TryOnGenerationInput,
  type TryOnGenerationResult,
} from './generation.types';
import { providerFetch, readProviderBody } from './provider-fetch';

type GeminiGenerateResponse = {
  responseId?: string;
  promptFeedback?: {
    blockReason?: string;
  };
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts?: Array<{
        text?: string;
        inlineData?: {
          mimeType?: string;
          data?: string;
        };
      }>;
    };
  }>;
};

const PROVIDER_NAME = 'gemini';

/**
 * Calls a Gemini image model. Takes the model explicitly so the provider
 * evaluation can compare several models with the production request shape.
 *
 * @internal Used by the provider evaluation (src/eval).
 */
export async function generateWithGemini(
  model: string,
  input: TryOnGenerationInput,
): Promise<TryOnGenerationResult> {
  const startedAt = Date.now();
  const response = await providerFetch(
    PROVIDER_NAME,
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': readGeminiApiKey(),
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: input.prompt },
              {
                inlineData: {
                  mimeType: input.sourceImage.mimeType,
                  data: input.sourceImage.buffer.toString('base64'),
                },
              },
              {
                inlineData: {
                  mimeType: input.productImage.mimeType,
                  data: input.productImage.buffer.toString('base64'),
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ['TEXT', 'IMAGE'],
        },
      }),
    },
  );

  const payload = await readProviderBody(
    PROVIDER_NAME,
    () => response.json() as Promise<GeminiGenerateResponse>,
  );
  const candidate = payload.candidates?.[0];
  const imagePart = candidate?.content?.parts?.find(
    (part) => part.inlineData?.data,
  );

  if (!imagePart?.inlineData?.data) {
    const reason =
      payload.promptFeedback?.blockReason ??
      candidate?.finishReason ??
      'no image part in response';
    throw new GenerationProviderError(
      PROVIDER_NAME,
      'refused',
      `completed without an image (${reason})`,
    );
  }

  return {
    providerJobId: payload.responseId ?? input.jobId,
    latencyMs: Date.now() - startedAt,
    resultBuffer: Buffer.from(imagePart.inlineData.data, 'base64'),
    resultMimeType: imagePart.inlineData.mimeType ?? null,
  };
}

@Injectable()
export class GeminiProvider implements ITryOnGenerationService {
  readonly name = PROVIDER_NAME;

  get model(): string {
    return readGeminiModel();
  }

  generate(input: TryOnGenerationInput): Promise<TryOnGenerationResult> {
    return generateWithGemini(readGeminiModel(), input);
  }
}
