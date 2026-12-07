import {
  evaluateGate,
  parseRatings,
  percentile,
  summarizeCandidate,
  type EvalGate,
  type EvalRecord,
} from './eval.scoring';

const GATE: EvalGate = {
  minSamples: 4,
  failureRateBelow: 0.3,
  p95LatencyMsBelow: 30_000,
  meanScoreAtLeast: 0.8,
};

function record(
  pairId: string,
  overrides: Partial<EvalRecord> = {},
): EvalRecord {
  return {
    pairId,
    candidateId: 'a',
    latencyMs: 10_000,
    failureCode: null,
    resultFile: `results/a/${pairId}.png`,
    aspectRatioDrift: 1,
    ...overrides,
  };
}

describe('percentile', () => {
  it('uses nearest rank', () => {
    const values = [5, 1, 4, 2, 3, 6, 7, 8, 9, 10];
    expect(percentile(values, 50)).toBe(5);
    expect(percentile(values, 95)).toBe(10);
    expect(percentile([7], 95)).toBe(7);
    expect(percentile([], 95)).toBe(0);
  });
});

describe('parseRatings', () => {
  it('reads ratings and skips blanks', () => {
    const ratings = parseRatings(
      'pairId,candidateId,rating\np1,a,5\np2,a,\r\np3,a,3\n',
    );
    expect([...ratings.entries()]).toEqual([
      ['a/p1', 5],
      ['a/p3', 3],
    ]);
  });

  it.each(['0', '6', '4.5', 'good'])('rejects rating %s', (rating) => {
    expect(() =>
      parseRatings(`pairId,candidateId,rating\np1,a,${rating}\n`),
    ).toThrow('rating must be 1-5');
  });

  it('rejects a missing header', () => {
    expect(() => parseRatings('p1,a,5\n')).toThrow('must start with');
  });
});

describe('summarizeCandidate and evaluateGate', () => {
  it('passes when every threshold holds', () => {
    const records = ['p1', 'p2', 'p3', 'p4'].map((id) => record(id));
    const ratings = parseRatings(
      'pairId,candidateId,rating\np1,a,4\np2,a,5\np3,a,4\np4,a,4\n',
    );

    const summary = summarizeCandidate('a', records, ratings);
    expect(summary.meanScore).toBeCloseTo(0.85);
    expect(evaluateGate(summary, GATE)).toEqual({
      candidateId: 'a',
      passed: true,
      reasons: [],
    });
  });

  it('counts failures, includes their latency, and scores only successes', () => {
    const records = [
      record('p1'),
      record('p2', { aspectRatioDrift: 1.5 }),
      record('p3'),
      record('p4', {
        failureCode: 'provider_timeout',
        latencyMs: 90_000,
        resultFile: null,
        aspectRatioDrift: null,
      }),
      record('p1', { candidateId: 'b' }),
    ];
    const ratings = parseRatings(
      'pairId,candidateId,rating\np1,a,5\np2,a,5\np3,a,5\n',
    );

    const summary = summarizeCandidate('a', records, ratings);
    expect(summary).toMatchObject({
      samples: 4,
      failures: 1,
      failureRate: 0.25,
      failuresByCode: { provider_timeout: 1 },
      reframed: 1,
      p95LatencyMs: 90_000,
      rated: 3,
      unrated: 0,
      meanScore: 1,
    });

    const result = evaluateGate(summary, GATE);
    expect(result.passed).toBe(false);
    expect(result.reasons).toEqual(['p95 latency 90.0s (must be below 30.0s)']);
  });

  it('fails rather than passes when data is missing', () => {
    const summary = summarizeCandidate(
      'a',
      [record('p1'), record('p2')],
      new Map(),
    );

    const result = evaluateGate(summary, GATE);
    expect(result.passed).toBe(false);
    expect(result.reasons).toEqual([
      'only 2 samples (need 4)',
      '2 successful results not rated',
      'no rated results',
    ]);
  });

  it('fails on failure rate and low score', () => {
    const records = [
      record('p1'),
      record('p2'),
      record('p3', { failureCode: 'provider_refused', resultFile: null }),
      record('p4', { failureCode: 'invalid_output', resultFile: null }),
    ];
    const ratings = parseRatings('pairId,candidateId,rating\np1,a,2\np2,a,3\n');

    expect(
      evaluateGate(summarizeCandidate('a', records, ratings), GATE).reasons,
    ).toEqual([
      'failure rate 50.0% (must be below 30.0%)',
      'mean score 0.50 (must be at least 0.8)',
    ]);
  });
});
