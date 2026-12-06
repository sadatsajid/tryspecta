/**
 * What the photo checker reports about an uploaded try-on photo.
 *
 * Deliberately excludes any inference about who the person is or their
 * personal attributes (age, gender, ethnicity). Age is handled by the 18+
 * attestation in the try-on consent, not by analysing faces.
 */
export interface PhotoCheckResult {
  faceCount: number;
  primaryFaceFrontal: boolean;
  eyesVisible: boolean;
  wearingGlasses: boolean;
  unsafeContent: boolean;
}

export interface PhotoCheckInput {
  buffer: Buffer;
  mimeType: string;
}

export interface IPhotoCheckService {
  readonly name: string;
  /**
   * Changes whenever the prompt, schema or model changes. Photos checked under
   * an older version are re-checked before their next use.
   */
  readonly version: string;
  check(input: PhotoCheckInput): Promise<PhotoCheckResult>;
}

export const PHOTO_CHECK_SERVICE = Symbol('PHOTO_CHECK_SERVICE');

/** The checker could not produce a trustworthy answer. Uploads fail closed. */
export class PhotoCheckUnavailableError extends Error {
  constructor(
    readonly provider: string,
    readonly detail: string,
  ) {
    super(`${provider} photo check unavailable: ${detail}`);
    this.name = 'PhotoCheckUnavailableError';
  }
}
