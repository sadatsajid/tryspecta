import sharp from 'sharp';
import { z } from 'zod';
import { readGeminiApiKey } from '../../config/try-on-env';

/** Faces stay recognisable at this size and the request stays small and fast. */
const CHECK_IMAGE_MAX_DIMENSION = 768;

/** The Gemini call could not produce a trustworthy JSON answer. */
class GeminiJsonUnavailableError extends Error {
  constructor(readonly detail: string) {
    super(detail);
    this.name = 'GeminiJsonUnavailableError';
  }
}

const geminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z.array(z.object({ text: z.string().optional() })),
          })
          .optional(),
      }),
    )
    .min(1),
});

/** Downscales and re-encodes an image for a check request. */
export function prepareCheckImage(buffer: Buffer): Promise<Buffer> {
  return (
    sharp(buffer)
      .rotate()
      .resize({
        width: CHECK_IMAGE_MAX_DIMENSION,
        height: CHECK_IMAGE_MAX_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true,
      })
      // Transparent product images would otherwise turn black, hiding dark frames.
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 85 })
      .toBuffer()
  );
}

/**
 * Pulls the JSON document out of a Gemini `generateContent` response. The
 * model's output is untrusted: anything unexpected throws.
 */
export function extractGeminiJson(payload: unknown): unknown {
  const response = geminiResponseSchema.safeParse(payload);
  if (!response.success) {
    throw new GeminiJsonUnavailableError(
      'response has no candidates (likely blocked)',
    );
  }

  const text = response.data.candidates[0].content?.parts
    .map((part) => part.text ?? '')
    .join('')
    .trim();
  if (!text) {
    throw new GeminiJsonUnavailableError('empty response');
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new GeminiJsonUnavailableError('response is not JSON');
  }
}

/** Describes which fields of a parsed answer failed validation. */
export function describeSchemaIssues(error: z.ZodError): string {
  return `response does not match schema: ${error.issues
    .map((issue) => issue.path.join('.'))
    .join(', ')}`;
}

/**
 * Sends a prompt plus JPEG images to a Gemini model with structured output
 * (temperature 0) and returns the raw response payload. Transport and HTTP
 * failures throw `GeminiJsonUnavailableError`.
 */
export async function requestGeminiJson(options: {
  model: string;
  prompt: string;
  /** JPEG buffers, in the order the prompt refers to them. */
  images: Buffer[];
  responseSchema: object;
  timeoutMs: number;
}): Promise<unknown> {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${options.model}:generateContent`,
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
                { text: options.prompt },
                ...options.images.map((image) => ({
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: image.toString('base64'),
                  },
                })),
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: options.responseSchema,
            temperature: 0,
          },
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(options.timeoutMs),
      },
    );

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new GeminiJsonUnavailableError(
        `HTTP ${response.status}: ${body.slice(0, 300)}`,
      );
    }

    return (await response.json()) as unknown;
  } catch (error) {
    if (error instanceof GeminiJsonUnavailableError) {
      throw error;
    }

    throw new GeminiJsonUnavailableError(
      error instanceof Error ? `${error.name}: ${error.message}` : 'unknown',
    );
  }
}
