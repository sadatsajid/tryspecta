import type { PhotoCheckResult } from '../../integrations/vision/photo-check.types';
import { decidePhotoScreening } from './photo-screening.policy';

const CLEAN: PhotoCheckResult = {
  faceCount: 1,
  primaryFaceFrontal: true,
  eyesVisible: true,
  wearingGlasses: false,
  unsafeContent: false,
};

describe('decidePhotoScreening', () => {
  it.each<[string, Partial<PhotoCheckResult>, string | null]>([
    ['clean single face', {}, null],
    ['no face', { faceCount: 0 }, 'no_face'],
    ['group photo', { faceCount: 3 }, 'multiple_faces'],
    ['turned away', { primaryFaceFrontal: false }, 'face_not_visible'],
    ['eyes hidden', { eyesVisible: false }, 'face_not_visible'],
    ['unsafe content', { unsafeContent: true }, 'unsafe_content'],
    // The most serious problem wins.
    [
      'unsafe group photo',
      { unsafeContent: true, faceCount: 2 },
      'unsafe_content',
    ],
    [
      'no face, also not frontal',
      { faceCount: 0, primaryFaceFrontal: false },
      'no_face',
    ],
  ])('%s', (_label, overrides, expected) => {
    expect(decidePhotoScreening({ ...CLEAN, ...overrides }).rejection).toBe(
      expected,
    );
  });

  it('warns, but does not reject, when the person already wears glasses', () => {
    expect(decidePhotoScreening({ ...CLEAN, wearingGlasses: true })).toEqual({
      rejection: null,
      warnings: ['wearing_glasses'],
    });
  });

  it('returns no warnings alongside a rejection', () => {
    expect(
      decidePhotoScreening({ ...CLEAN, wearingGlasses: true, faceCount: 2 })
        .warnings,
    ).toEqual([]);
  });
});
