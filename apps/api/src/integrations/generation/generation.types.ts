export interface GenerationImageInput {
  buffer: Buffer;
  mimeType: string;
}

export interface TryOnGenerationInput {
  jobId: string;
  sourceImage: GenerationImageInput;
  productImage: GenerationImageInput;
  prompt: string;
}

export interface TryOnGenerationResult {
  providerJobId: string;
  latencyMs: number;
  resultBuffer: Buffer;
  /** Content type the provider reported for the result, if any. */
  resultMimeType: string | null;
}

export interface ITryOnGenerationService {
  readonly name: string;
  /** Model or endpoint identity. Part of the result cache key. */
  readonly model: string;
  generate(input: TryOnGenerationInput): Promise<TryOnGenerationResult>;
}

/**
 * - `timeout`: the provider did not answer within the time limit.
 * - `unavailable`: rate limited, 5xx or network failure. Worth retrying.
 * - `refused`: the provider answered but produced no usable image
 *   (4xx, safety refusal, text-only reply). Not worth retrying.
 */
export type GenerationFailureKind = 'timeout' | 'unavailable' | 'refused';

export class GenerationProviderError extends Error {
  constructor(
    readonly provider: string,
    readonly kind: GenerationFailureKind,
    readonly detail: string,
  ) {
    super(`${provider} generation ${kind}: ${detail}`);
    this.name = 'GenerationProviderError';
  }
}
