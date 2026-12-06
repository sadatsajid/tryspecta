import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  readResultCheckMode,
  type ResultCheckMode,
} from '../../config/try-on-env';
import {
  RESULT_CHECK_SERVICE,
  type IResultCheckService,
  type ResultCheckInput,
} from '../../integrations/vision/result-check.types';
import {
  RESULT_QUALITY_POLICY_REVISION,
  decideResultQuality,
  type ResultQualityIssue,
} from './result-quality.policy';

export type ResultQualityVerdict = 'pass' | 'fail' | 'unavailable';

/** What is stored on a result. Null fields mean the check is off. */
export interface ResultQualityAssessment {
  verdict: ResultQualityVerdict | null;
  rating: number | null;
  issues: ResultQualityIssue[];
  version: string | null;
}

const RESULT_QUALITY_NOT_CHECKED: ResultQualityAssessment = {
  verdict: null,
  rating: null,
  issues: [],
  version: null,
};

/**
 * Scores generated results. Never throws: a checker that cannot answer gives
 * the verdict `unavailable`, which never blocks a result, because the user has
 * already paid and the result is most likely fine.
 */
@Injectable()
export class ResultQualityService {
  private readonly logger = new Logger(ResultQualityService.name);

  constructor(
    @Inject(RESULT_CHECK_SERVICE)
    private readonly resultCheck: IResultCheckService,
  ) {}

  /** Read once per job so a config change cannot split one job's behaviour. */
  get mode(): ResultCheckMode {
    return readResultCheckMode();
  }

  /** Whether a cached result with this stored verdict may be served. */
  isServable(verdict: string | null): boolean {
    return this.mode !== 'enforce' || verdict !== 'fail';
  }

  async assess(
    mode: ResultCheckMode,
    jobId: string,
    input: ResultCheckInput,
  ): Promise<ResultQualityAssessment> {
    if (mode === 'off') {
      return RESULT_QUALITY_NOT_CHECKED;
    }

    const version = `${this.resultCheck.version}.r${RESULT_QUALITY_POLICY_REVISION}`;
    try {
      const result = await this.resultCheck.check(input);
      const decision = decideResultQuality(result);
      if (!decision.passed) {
        this.logger.warn(
          `Result check failed for job ${jobId} (${mode}): ${decision.issues.join(', ')}`,
        );
      }

      return {
        verdict: decision.passed ? 'pass' : 'fail',
        rating: result.overallRating,
        issues: decision.issues,
        version,
      };
    } catch (error) {
      this.logger.error(
        `Result check unavailable for job ${jobId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return { verdict: 'unavailable', rating: null, issues: [], version };
    }
  }
}
