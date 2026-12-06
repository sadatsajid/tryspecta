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
  ResultCheckUnavailableError,
  type IResultCheckService,
  type ResultCheckInput,
  type ResultCheckResult,
} from './result-check.types';

const PROVIDER_NAME = 'gemini';
const CHECK_TIMEOUT_MS = 15_000;

const CHECK_PROMPT = [
  'You are the quality check of a virtual eyewear try-on.',
  'Image 1 is the original photo. Image 2 is the eyewear product. Image 3 is an edit of image 1 that should add that eyewear.',
  'Report only the requested fields about image 3.',
  'samePerson: true if the face in image 3 is unchanged from image 1 apart from the added eyewear (same facial features, expression and pose); false if the edit altered or replaced the face.',
  'eyewearPresent: true if the person in image 3 is clearly wearing eyewear.',
  'frameMatchesProduct: true if that eyewear matches image 2 in frame shape and colour.',
  'naturalLooking: true if image 3 has no obvious artefacts, warping, duplicated features or unnatural lighting.',
  'overallRating: 1 (unusable) to 5 (indistinguishable from a real photo of this person wearing this product).',
  'Do not identify the person. Do not estimate age, gender, ethnicity, or any other personal attribute.',
].join(' ');

/** Gemini `responseSchema` (OpenAPI subset). */
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    samePerson: { type: 'BOOLEAN' },
    eyewearPresent: { type: 'BOOLEAN' },
    frameMatchesProduct: { type: 'BOOLEAN' },
    naturalLooking: { type: 'BOOLEAN' },
    overallRating: { type: 'INTEGER' },
  },
  required: [
    'samePerson',
    'eyewearPresent',
    'frameMatchesProduct',
    'naturalLooking',
    'overallRating',
  ],
} as const;

const resultCheckSchema = z.object({
  samePerson: z.boolean(),
  eyewearPresent: z.boolean(),
  frameMatchesProduct: z.boolean(),
  naturalLooking: z.boolean(),
  overallRating: z.int().min(1).max(5),
});

function toUnavailable(error: unknown): ResultCheckUnavailableError {
  return new ResultCheckUnavailableError(
    PROVIDER_NAME,
    error instanceof Error ? error.message : String(error),
  );
}

/**
 * Parses a Gemini `generateContent` response into a check result. The model's
 * output is untrusted, so anything off-schema fails closed.
 *
 * @internal Exported for tests.
 */
export function parseResultCheckResponse(payload: unknown): ResultCheckResult {
  let json: unknown;
  try {
    json = extractGeminiJson(payload);
  } catch (error) {
    throw toUnavailable(error);
  }

  const result = resultCheckSchema.safeParse(json);
  if (!result.success) {
    throw new ResultCheckUnavailableError(
      PROVIDER_NAME,
      describeSchemaIssues(result.error),
    );
  }

  return result.data;
}

@Injectable()
export class GeminiResultCheckProvider implements IResultCheckService {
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

  async check(input: ResultCheckInput): Promise<ResultCheckResult> {
    let payload: unknown;
    try {
      const images = await Promise.all(
        [input.source, input.product, input.result].map((image) =>
          prepareCheckImage(image.buffer),
        ),
      );
      payload = await requestGeminiJson({
        model: readGeminiCheckModel(),
        prompt: CHECK_PROMPT,
        images,
        responseSchema: RESPONSE_SCHEMA,
        timeoutMs: CHECK_TIMEOUT_MS,
      });
    } catch (error) {
      throw toUnavailable(error);
    }

    return parseResultCheckResponse(payload);
  }
}
