import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { readGeminiApiKey, readGeminiModel } from '../../config/try-on-env';
import type {
  ITryOnGenerationService,
  TryOnGenerationInput,
  TryOnGenerationResult,
} from './generation.types';

type GeminiGenerateResponse = {
  responseId?: string;
  candidates?: Array<{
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

@Injectable()
export class GeminiProvider implements ITryOnGenerationService {
  readonly name = 'gemini';

  async generate(input: TryOnGenerationInput): Promise<TryOnGenerationResult> {
    const startedAt = Date.now();
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${readGeminiModel()}:generateContent`,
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
        cache: 'no-store',
      },
    );

    if (!response.ok) {
      const body = await response.text();
      throw new InternalServerErrorException(
        `Gemini generation failed: ${body || response.statusText}`,
      );
    }

    const payload = (await response.json()) as GeminiGenerateResponse;
    const imagePart = payload.candidates?.[0]?.content?.parts?.find(
      (part) => part.inlineData?.data,
    );

    if (!imagePart?.inlineData?.data) {
      throw new InternalServerErrorException(
        'Gemini generation completed without an image payload',
      );
    }

    return {
      providerJobId: payload.responseId ?? input.jobId,
      latencyMs: Date.now() - startedAt,
      resultBuffer: Buffer.from(imagePart.inlineData.data, 'base64'),
    };
  }
}
