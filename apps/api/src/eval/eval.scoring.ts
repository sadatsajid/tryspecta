import { TryOnSystemFailureCodeSchema } from '@repo/validators';
import { z } from 'zod';

const RATING_MIN = 1;
const RATING_MAX = 5;
/** Above this relative change the result counts as reframed. */
const ASPECT_RATIO_DRIFT_TOLERANCE = 0.05;

export const evalRecordSchema = z.object({
  pairId: z.string(),
  candidateId: z.string(),
  /** Wall-clock time the user would wait, including failed attempts. */
  latencyMs: z.number().nonnegative(),
  failureCode: TryOnSystemFailureCodeSchema.nullable(),
  /** Relative to the run directory. Null when the attempt failed. */
  resultFile: z.string().nullable(),
  /**
   * Result aspect ratio relative to the selfie's (1 = unchanged). A large
   * drift means the provider reframed or cropped the photo.
   */
  aspectRatioDrift: z.number().nullable(),
});
export type EvalRecord = z.infer<typeof evalRecordSchema>;

export const gateSchema = z.object({
  /** Fewer samples than this per candidate cannot pass the gate. */
  minSamples: z.int().positive(),
  failureRateBelow: z.number().min(0).max(1),
  p95LatencyMsBelow: z.number().positive(),
  /** Mean of rating / 5 over successful results. */
  meanScoreAtLeast: z.number().min(0).max(1),
});
/** @internal Exported for tests. */
export type EvalGate = z.infer<typeof gateSchema>;

export interface CandidateSummary {
  candidateId: string;
  samples: number;
  failures: number;
  failureRate: number;
  failuresByCode: Record<string, number>;
  /** Successful results whose framing differs from the selfie. Reported, not gated. */
  reframed: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  rated: number;
  unrated: number;
  meanScore: number | null;
}

export interface GateResult {
  candidateId: string;
  passed: boolean;
  reasons: string[];
}

/**
 * Nearest-rank percentile.
 *
 * @internal Exported for tests.
 */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(Math.max(rank, 1), sorted.length) - 1];
}

function ratingKey(pairId: string, candidateId: string): string {
  return `${candidateId}/${pairId}`;
}

/**
 * Reads the filled-in ratings sheet. A blank rating means "not rated yet";
 * anything else outside 1..5 is an error rather than a silent skip.
 */
export function parseRatings(csv: string): Map<string, number> {
  const lines = csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const header = lines.shift();
  if (header !== 'pairId,candidateId,rating') {
    throw new Error('ratings.csv must start with "pairId,candidateId,rating"');
  }

  const ratings = new Map<string, number>();
  for (const [index, line] of lines.entries()) {
    const [pairId, candidateId, rawRating = ''] = line.split(',');
    if (!pairId || !candidateId) {
      throw new Error(`ratings.csv line ${index + 2} is malformed`);
    }

    if (rawRating.trim() === '') {
      continue;
    }

    const rating = Number(rawRating);
    if (
      !Number.isInteger(rating) ||
      rating < RATING_MIN ||
      rating > RATING_MAX
    ) {
      throw new Error(
        `ratings.csv line ${index + 2}: rating must be ${RATING_MIN}-${RATING_MAX}, got "${rawRating}"`,
      );
    }

    ratings.set(ratingKey(pairId, candidateId), rating);
  }

  return ratings;
}

export function summarizeCandidate(
  candidateId: string,
  records: EvalRecord[],
  ratings: Map<string, number>,
): CandidateSummary {
  const own = records.filter((record) => record.candidateId === candidateId);
  const failed = own.filter((record) => record.failureCode !== null);
  const succeeded = own.filter((record) => record.failureCode === null);
  const latencies = own.map((record) => record.latencyMs);

  const failuresByCode: Record<string, number> = {};
  for (const record of failed) {
    const code = record.failureCode ?? 'unknown';
    failuresByCode[code] = (failuresByCode[code] ?? 0) + 1;
  }

  const scores = succeeded
    .map((record) => ratings.get(ratingKey(record.pairId, candidateId)))
    .filter((rating): rating is number => rating !== undefined)
    .map((rating) => rating / RATING_MAX);

  return {
    candidateId,
    samples: own.length,
    failures: failed.length,
    failureRate: own.length === 0 ? 0 : failed.length / own.length,
    failuresByCode,
    reframed: succeeded.filter(
      (record) =>
        record.aspectRatioDrift !== null &&
        Math.abs(record.aspectRatioDrift - 1) > ASPECT_RATIO_DRIFT_TOLERANCE,
    ).length,
    p50LatencyMs: percentile(latencies, 50),
    p95LatencyMs: percentile(latencies, 95),
    rated: scores.length,
    unrated: succeeded.length - scores.length,
    meanScore:
      scores.length === 0
        ? null
        : scores.reduce((sum, score) => sum + score, 0) / scores.length,
  };
}

/** Every threshold must hold. Missing data fails the gate, never passes it. */
export function evaluateGate(
  summary: CandidateSummary,
  gate: EvalGate,
): GateResult {
  const reasons: string[] = [];

  if (summary.samples < gate.minSamples) {
    reasons.push(`only ${summary.samples} samples (need ${gate.minSamples})`);
  }

  if (summary.failureRate >= gate.failureRateBelow) {
    reasons.push(
      `failure rate ${formatPercent(summary.failureRate)} (must be below ${formatPercent(gate.failureRateBelow)})`,
    );
  }

  if (summary.p95LatencyMs >= gate.p95LatencyMsBelow) {
    reasons.push(
      `p95 latency ${formatSeconds(summary.p95LatencyMs)} (must be below ${formatSeconds(gate.p95LatencyMsBelow)})`,
    );
  }

  if (summary.unrated > 0) {
    reasons.push(`${summary.unrated} successful results not rated`);
  }

  if (summary.meanScore === null) {
    reasons.push('no rated results');
  } else if (summary.meanScore < gate.meanScoreAtLeast) {
    reasons.push(
      `mean score ${summary.meanScore.toFixed(2)} (must be at least ${gate.meanScoreAtLeast})`,
    );
  }

  return {
    candidateId: summary.candidateId,
    passed: reasons.length === 0,
    reasons,
  };
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}
