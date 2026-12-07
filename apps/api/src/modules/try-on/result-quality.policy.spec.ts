import { decideResultQuality } from './result-quality.policy';

const PASSING = {
  samePerson: true,
  eyewearPresent: true,
  frameMatchesProduct: true,
  naturalLooking: true,
  overallRating: 5,
};

describe('decideResultQuality', () => {
  it('passes a clean result with no issues', () => {
    expect(decideResultQuality(PASSING)).toEqual({ passed: true, issues: [] });
  });

  it.each([
    [{ samePerson: false }, false, ['face_changed']],
    [{ eyewearPresent: false }, false, ['eyewear_missing']],
    [{ frameMatchesProduct: false }, true, ['frame_mismatch']],
    [{ naturalLooking: false }, true, ['unnatural']],
    [
      { samePerson: false, eyewearPresent: false, naturalLooking: false },
      false,
      ['face_changed', 'eyewear_missing', 'unnatural'],
    ],
  ])('%j gives passed=%s with issues %j', (overrides, passed, issues) => {
    expect(decideResultQuality({ ...PASSING, ...overrides })).toEqual({
      passed,
      issues,
    });
  });

  it('does not gate on the rating', () => {
    expect(decideResultQuality({ ...PASSING, overallRating: 1 }).passed).toBe(
      true,
    );
  });
});
