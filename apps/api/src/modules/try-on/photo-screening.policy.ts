import type { TryOnPhotoWarning, TryOnRejectionCode } from '@repo/types';
import type { PhotoCheckResult } from '../../integrations/vision/photo-check.types';

interface PhotoScreeningDecision {
  rejection: TryOnRejectionCode | null;
  warnings: TryOnPhotoWarning[];
}

/**
 * Bump when the decision rules below change, so photos screened under the
 * old rules are screened again before their next use.
 */
export const PHOTO_SCREENING_POLICY_REVISION = 1;

/**
 * Turns a raw check result into a decision. Order matters: the most serious
 * problem wins, so the user is told about it first.
 */
export function decidePhotoScreening(
  result: PhotoCheckResult,
): PhotoScreeningDecision {
  const warnings: TryOnPhotoWarning[] = result.wearingGlasses
    ? ['wearing_glasses']
    : [];

  if (result.unsafeContent) {
    return { rejection: 'unsafe_content', warnings: [] };
  }

  if (result.faceCount === 0) {
    return { rejection: 'no_face', warnings: [] };
  }

  if (result.faceCount > 1) {
    return { rejection: 'multiple_faces', warnings: [] };
  }

  if (!result.primaryFaceFrontal || !result.eyesVisible) {
    return { rejection: 'face_not_visible', warnings: [] };
  }

  return { rejection: null, warnings };
}
