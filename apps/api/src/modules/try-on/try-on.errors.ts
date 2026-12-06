import type {
  TryOnFailureCode,
  TryOnRejectionCode,
  TryOnSystemFailureCode,
} from '@repo/types';
import {
  GenerationProviderError,
  type GenerationFailureKind,
} from '../../integrations/generation/generation.types';

/**
 * The user's photo cannot be used. Maps to job status `rejected`.
 */
export class TryOnRejectionError extends Error {
  constructor(readonly code: TryOnRejectionCode) {
    super(TRY_ON_FAILURE_MESSAGES[code]);
    this.name = 'TryOnRejectionError';
  }
}

/**
 * Something failed on our side or the provider's. Maps to job status `failed`.
 * `detail` is for server logs only and must never reach the user.
 */
export class TryOnSystemError extends Error {
  constructor(
    readonly code: TryOnSystemFailureCode,
    readonly retryable: boolean,
    readonly detail?: string,
  ) {
    super(TRY_ON_FAILURE_MESSAGES[code]);
    this.name = 'TryOnSystemError';
  }
}

/**
 * Thrown when a job finished generating but is no longer `processing`
 * (for example the stale sweep already failed and refunded it).
 */
export class TryOnJobNoLongerActiveError extends Error {
  constructor(readonly jobId: string) {
    super(`Try-on job ${jobId} is no longer processing`);
    this.name = 'TryOnJobNoLongerActiveError';
  }
}

export const TRY_ON_FAILURE_MESSAGES: Record<TryOnFailureCode, string> = {
  unsupported_format: 'Use a JPG, PNG, or WebP image.',
  too_small: 'Upload a clearer photo at least 800px wide and tall.',
  bad_aspect_ratio:
    'Use a portrait or near-square photo for more reliable results.',
  no_face:
    'We could not find a face. Use a clear, well-lit photo of your face.',
  multiple_faces: 'Use a photo with only you in it.',
  face_not_visible:
    'Face the camera with both eyes visible. Remove sunglasses and move hair or hands away.',
  unsafe_content: 'This photo cannot be used. Please choose a different one.',
  provider_timeout:
    'This try-on took too long on our side. Your credit was refunded.',
  provider_unavailable:
    'Our try-on service is busy right now. Your credit was refunded.',
  provider_refused:
    'We could not generate this try-on. Your credit was refunded.',
  invalid_output:
    'We could not generate a usable image. Your credit was refunded.',
  asset_unavailable:
    'This frame is temporarily unavailable for try-on. Your credit was refunded.',
  timed_out: 'This try-on took too long and your credit was refunded.',
  internal_error: 'Something went wrong on our side. Your credit was refunded.',
  check_unavailable:
    'We could not check this photo right now. Please try again in a moment.',
  quality_check_failed:
    'We could not generate a try-on that looks right. Your credit was refunded.',
};

const PROVIDER_FAILURE_CODES: Record<
  GenerationFailureKind,
  TryOnSystemFailureCode
> = {
  timeout: 'provider_timeout',
  unavailable: 'provider_unavailable',
  refused: 'provider_refused',
};

/** Maps any non-rejection failure to the system failure code it represents. */
export function toTryOnSystemError(error: unknown): TryOnSystemError {
  if (error instanceof TryOnSystemError) {
    return error;
  }

  if (error instanceof GenerationProviderError) {
    return new TryOnSystemError(
      PROVIDER_FAILURE_CODES[error.kind],
      error.kind !== 'refused',
      error.message,
    );
  }

  return new TryOnSystemError(
    'internal_error',
    false,
    error instanceof Error ? error.message : String(error),
  );
}
