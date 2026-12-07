import type { ResultCheckResult } from '../../integrations/vision/result-check.types';

export type ResultQualityIssue =
  | 'face_changed'
  | 'eyewear_missing'
  | 'frame_mismatch'
  | 'unnatural';

/**
 * Bump when the decision rules below change, so stored verdicts can be told
 * apart from ones made under the old rules.
 */
export const RESULT_QUALITY_POLICY_REVISION = 1;

/**
 * A result passes only if the face is unchanged and eyewear is present: those
 * are the failures a user would never accept. Frame match and naturalness are
 * recorded as issues to calibrate on in shadow mode, but do not fail a result.
 */
export function decideResultQuality(result: ResultCheckResult): {
  passed: boolean;
  issues: ResultQualityIssue[];
} {
  const issues: ResultQualityIssue[] = [];
  if (!result.samePerson) issues.push('face_changed');
  if (!result.eyewearPresent) issues.push('eyewear_missing');
  if (!result.frameMatchesProduct) issues.push('frame_mismatch');
  if (!result.naturalLooking) issues.push('unnatural');

  return {
    passed: result.samePerson && result.eyewearPresent,
    issues,
  };
}
