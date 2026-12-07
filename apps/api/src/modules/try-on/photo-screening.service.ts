import { Inject, Injectable, Logger } from '@nestjs/common';
import type { TryOnPhotoWarning } from '@repo/types';
import {
  PHOTO_CHECK_SERVICE,
  PhotoCheckUnavailableError,
  type IPhotoCheckService,
  type PhotoCheckInput,
} from '../../integrations/vision/photo-check.types';
import {
  PHOTO_SCREENING_POLICY_REVISION,
  decidePhotoScreening,
} from './photo-screening.policy';
import { TryOnRejectionError, TryOnSystemError } from './try-on.errors';

interface PhotoScreeningPass {
  version: string;
  warnings: TryOnPhotoWarning[];
}

/**
 * Decides whether a photo may be used for try-on. Throws
 * `TryOnRejectionError` for unusable photos and `TryOnSystemError`
 * (`check_unavailable`) when the checker cannot answer: uploads fail closed.
 */
@Injectable()
export class PhotoScreeningService {
  private readonly logger = new Logger(PhotoScreeningService.name);

  constructor(
    @Inject(PHOTO_CHECK_SERVICE)
    private readonly photoCheck: IPhotoCheckService,
  ) {}

  /** Screening version stored on each saved photo. */
  get currentVersion(): string {
    return `${this.photoCheck.version}.r${PHOTO_SCREENING_POLICY_REVISION}`;
  }

  isCurrent(version: string | null): boolean {
    return version === this.currentVersion;
  }

  async screen(input: PhotoCheckInput): Promise<PhotoScreeningPass> {
    const version = this.currentVersion;
    let result;
    try {
      result = await this.photoCheck.check(input);
    } catch (error) {
      const detail =
        error instanceof PhotoCheckUnavailableError
          ? error.message
          : error instanceof Error
            ? `${error.name}: ${error.message}`
            : String(error);
      this.logger.error(`Photo check unavailable: ${detail}`);
      throw new TryOnSystemError('check_unavailable', true, detail);
    }

    const decision = decidePhotoScreening(result);
    if (decision.rejection) {
      throw new TryOnRejectionError(decision.rejection);
    }

    return { version, warnings: decision.warnings };
  }
}
