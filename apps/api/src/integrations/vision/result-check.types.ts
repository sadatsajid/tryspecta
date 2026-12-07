import type { GenerationImageInput } from '../generation/generation.types';

/**
 * What the result checker reports about a generated try-on image.
 *
 * `samePerson` compares the face in the result with the face in the selfie.
 * It is an edit-fidelity judgement on two images the user supplied and
 * consented to; nothing identifies who the person is and no face data is
 * kept, only the booleans below.
 */
export interface ResultCheckResult {
  /** The face is unchanged apart from the added eyewear. */
  samePerson: boolean;
  eyewearPresent: boolean;
  /** The eyewear matches the product image in shape and colour. */
  frameMatchesProduct: boolean;
  /** No obvious artefacts, warping or unnatural lighting. */
  naturalLooking: boolean;
  /** 1 (unusable) to 5 (indistinguishable from a real photo). */
  overallRating: number;
}

export interface ResultCheckInput {
  /** The normalized selfie sent to generation. */
  source: GenerationImageInput;
  product: GenerationImageInput;
  result: GenerationImageInput;
}

export interface IResultCheckService {
  readonly name: string;
  /** Changes whenever the prompt, schema or model changes. */
  readonly version: string;
  check(input: ResultCheckInput): Promise<ResultCheckResult>;
}

export const RESULT_CHECK_SERVICE = Symbol('RESULT_CHECK_SERVICE');

/** The checker could not produce a trustworthy answer. */
export class ResultCheckUnavailableError extends Error {
  constructor(
    readonly provider: string,
    readonly detail: string,
  ) {
    super(`${provider} result check unavailable: ${detail}`);
    this.name = 'ResultCheckUnavailableError';
  }
}
