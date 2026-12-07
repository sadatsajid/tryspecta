import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { readGeminiCheckModel } from '../../config/try-on-env';
import {
  describeSchemaIssues,
  extractGeminiJson,
  prepareCheckImage,
  requestGeminiJson,
} from './gemini-json';
import {
  PhotoCheckUnavailableError,
  type IPhotoCheckService,
  type PhotoCheckInput,
  type PhotoCheckResult,
} from './photo-check.types';

const PROVIDER_NAME = 'gemini';
const CHECK_TIMEOUT_MS = 15_000;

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

/**
 * Parses a Gemini `generateContent` response into a check result. The model's
 * output is untrusted, so anything off-schema fails closed.
 *
 * @internal Exported for tests.
 */
export function parsePhotoCheckResponse(payload: unknown): PhotoCheckResult {
  let json: unknown;
  try {
    json = extractGeminiJson(payload);
  } catch (error) {
    throw toUnavailable(error);
  }

  const result = photoCheckResultSchema.safeParse(json);
  if (!result.success) {
    throw new PhotoCheckUnavailableError(
      PROVIDER_NAME,
      describeSchemaIssues(result.error),
    );
  }

  return result.data;
}

function toUnavailable(error: unknown): PhotoCheckUnavailableError {
  return new PhotoCheckUnavailableError(
    PROVIDER_NAME,
    error instanceof Error ? error.message : String(error),
  );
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
    let payload: unknown;
    try {
      payload = await requestGeminiJson({
        model: readGeminiCheckModel(),
        prompt: CHECK_PROMPT,
        images: [await prepareCheckImage(input.buffer)],
        responseSchema: RESPONSE_SCHEMA,
        timeoutMs: CHECK_TIMEOUT_MS,
      });
    } catch (error) {
      throw toUnavailable(error);
    }

    return parsePhotoCheckResponse(payload);
  }
}
