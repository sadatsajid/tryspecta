import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { z } from 'zod';
import {
  readGeminiApiKey,
  readGeminiCheckModel,
} from '../../config/try-on-env';
import {
  PhotoCheckUnavailableError,
  type IPhotoCheckService,
  type PhotoCheckInput,
  type PhotoCheckResult,
} from './photo-check.types';

const PROVIDER_NAME = 'gemini';
const CHECK_TIMEOUT_MS = 15_000;
/** Faces stay detectable at this size and the request stays small and fast. */
const CHECK_IMAGE_MAX_DIMENSION = 768;

const CHECK_PROMPT = [
  'You are the photo screening step of a virtual eyewear try-on.',
  'Look at the image and report only the requested fields.',
  'faceCount: number of distinct human faces clearly visible, including people in the background.',
  'primaryFaceFrontal: true if the main face roughly faces the camera, with both eyes and the nose visible.',
  'eyesVisible: true if both eyes of the main face are unobstructed (not covered by hands, hair, or opaque sunglasses).',
  'wearingGlasses: true if the main person is wearing glasses or sunglasses.',
  'unsafeContent: true if the image contains nudity, sexual content, or graphic violence.',
  'Do not identify the person. Do not estimate age, gender, ethnicity, or any other personal attribute.',
].join(' ');

/** Gemini `responseSchema` (OpenAPI subset). */
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    faceCount: { type: 'INTEGER' },
    primaryFaceFrontal: { type: 'BOOLEAN' },
    eyesVisible: { type: 'BOOLEAN' },
    wearingGlasses: { type: 'BOOLEAN' },
    unsafeContent: { type: 'BOOLEAN' },
  },
  required: [
    'faceCount',
    'primaryFaceFrontal',
    'eyesVisible',
    'wearingGlasses',
    'unsafeContent',
  ],
} as const;

const photoCheckResultSchema = z.object({
  faceCount: z.int().min(0).max(100),
  primaryFaceFrontal: z.boolean(),
  eyesVisible: z.boolean(),
  wearingGlasses: z.boolean(),
  unsafeContent: z.boolean(),
});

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

/**
 * Parses a Gemini `generateContent` response into a check result. The model's
 * output is untrusted, so anything off-schema fails closed.
 *
 * @internal Exported for tests.
 */
export function parsePhotoCheckResponse(payload: unknown): PhotoCheckResult {
  const response = geminiResponseSchema.safeParse(payload);
  if (!response.success) {
    throw new PhotoCheckUnavailableError(
      PROVIDER_NAME,
      'response has no candidates (likely blocked)',
    );
  }

  const text = response.data.candidates[0].content?.parts
    .map((part) => part.text ?? '')
    .join('')
    .trim();
  if (!text) {
    throw new PhotoCheckUnavailableError(PROVIDER_NAME, 'empty response');
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new PhotoCheckUnavailableError(PROVIDER_NAME, 'response is not JSON');
  }

  const result = photoCheckResultSchema.safeParse(json);
  if (!result.success) {
    throw new PhotoCheckUnavailableError(
      PROVIDER_NAME,
      `response does not match schema: ${result.error.issues
        .map((issue) => issue.path.join('.'))
        .join(', ')}`,
    );
  }

  return result.data;
}

@Injectable()
export class GeminiPhotoCheckProvider implements IPhotoCheckService {
  readonly name = PROVIDER_NAME;

  get version(): string {
    const fingerprint = createHash('sha256')
      .update(
        [
          readGeminiCheckModel(),
          CHECK_PROMPT,
          JSON.stringify(RESPONSE_SCHEMA),
        ].join('\n'),
      )
      .digest('hex')
      .slice(0, 12);
    return `gemini-${fingerprint}`;
  }

  async check(input: PhotoCheckInput): Promise<PhotoCheckResult> {
    const image = await sharp(input.buffer)
      .rotate()
      .resize({
        width: CHECK_IMAGE_MAX_DIMENSION,
        height: CHECK_IMAGE_MAX_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85 })
      .toBuffer();

    let response: Response;
    let payload: unknown;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${readGeminiCheckModel()}:generateContent`,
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
                  { text: CHECK_PROMPT },
                  {
                    inlineData: {
                      mimeType: 'image/jpeg',
                      data: image.toString('base64'),
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              responseSchema: RESPONSE_SCHEMA,
              temperature: 0,
            },
          }),
          cache: 'no-store',
          signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
        },
      );

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new PhotoCheckUnavailableError(
          PROVIDER_NAME,
          `HTTP ${response.status}: ${body.slice(0, 300)}`,
        );
      }

      payload = await response.json();
    } catch (error) {
      if (error instanceof PhotoCheckUnavailableError) {
        throw error;
      }

      throw new PhotoCheckUnavailableError(
        PROVIDER_NAME,
        error instanceof Error ? `${error.name}: ${error.message}` : 'unknown',
      );
    }

    return parsePhotoCheckResponse(payload);
  }
}
