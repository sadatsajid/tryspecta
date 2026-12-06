import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import {
  TRY_ON_PROMPT_VERSION,
  buildTryOnPrompt,
} from '../modules/try-on/try-on.prompt';
import { detectResultMimeType } from '../modules/try-on/try-on.images';
import { toTryOnSystemError } from '../modules/try-on/try-on.errors';
import type { EvalCandidate } from './eval.candidates';
import type { EvalPair } from './eval.dataset';
import type { EvalRecord } from './eval.scoring';

export const MIME_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const evalRunMetadataSchema = z.object({
  startedAt: z.string(),
  promptVersion: z.string(),
  candidates: z.array(
    z.object({ id: z.string(), provider: z.string(), model: z.string() }),
  ),
  pairIds: z.array(z.string()),
});
export type EvalRunMetadata = z.infer<typeof evalRunMetadataSchema>;

/**
 * Runs one attempt per pair and candidate, with the production prompt and
 * output check. No retries: the failure rate is what a user would see.
 */
async function runAttempt(
  runDir: string,
  pair: EvalPair,
  candidate: EvalCandidate,
): Promise<EvalRecord> {
  const startedAt = Date.now();
  try {
    const result = await candidate.generate({
      jobId: `eval-${pair.id}`,
      prompt: buildTryOnPrompt(pair.productName),
      sourceImage: pair.source,
      productImage: pair.product,
    });
    const mimeType = await detectResultMimeType(
      result.resultBuffer,
      result.resultMimeType,
    );
    const latencyMs = Date.now() - startedAt;

    const [source, output] = await Promise.all([
      sharp(pair.source.buffer).metadata(),
      sharp(result.resultBuffer).metadata(),
    ]);
    const aspectRatioDrift =
      output.width && output.height && source.width && source.height
        ? output.width / output.height / (source.width / source.height)
        : null;

    const resultFile = join(
      'results',
      candidate.id,
      `${pair.id}.${MIME_TO_EXTENSION[mimeType]}`,
    );
    await writeFile(join(runDir, resultFile), result.resultBuffer);

    return {
      pairId: pair.id,
      candidateId: candidate.id,
      latencyMs,
      failureCode: null,
      resultFile,
      aspectRatioDrift,
    };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    const systemError = toTryOnSystemError(error);
    console.warn(
      `  ${candidate.id} / ${pair.id}: ${systemError.code}` +
        (systemError.detail ? ` (${systemError.detail})` : ''),
    );

    return {
      pairId: pair.id,
      candidateId: candidate.id,
      latencyMs,
      failureCode: systemError.code,
      resultFile: null,
      aspectRatioDrift: null,
    };
  }
}

async function runWithConcurrency<T>(
  tasks: Array<() => Promise<T>>,
  concurrency: number,
): Promise<T[]> {
  const results: T[] = new Array<T>(tasks.length);
  let next = 0;

  async function lane(): Promise<void> {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]();
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, tasks.length) }, lane),
  );
  return results;
}

export async function runEval(options: {
  runDir: string;
  pairs: EvalPair[];
  candidates: EvalCandidate[];
  concurrency: number;
}): Promise<{ metadata: EvalRunMetadata; records: EvalRecord[] }> {
  const { runDir, pairs, candidates, concurrency } = options;
  await mkdir(join(runDir, 'inputs'), { recursive: true });
  for (const candidate of candidates) {
    await mkdir(join(runDir, 'results', candidate.id), { recursive: true });
  }

  for (const pair of pairs) {
    await writeFile(
      join(runDir, 'inputs', `${pair.id}-selfie.webp`),
      pair.source.buffer,
    );
    await writeFile(
      join(
        runDir,
        'inputs',
        `${pair.id}-product.${MIME_TO_EXTENSION[pair.product.mimeType]}`,
      ),
      pair.product.buffer,
    );
  }

  const metadata: EvalRunMetadata = {
    startedAt: new Date().toISOString(),
    promptVersion: TRY_ON_PROMPT_VERSION,
    candidates: candidates.map(({ id, provider, model }) => ({
      id,
      provider,
      model,
    })),
    pairIds: pairs.map((pair) => pair.id),
  };

  let done = 0;
  const total = pairs.length * candidates.length;
  const tasks = pairs.flatMap((pair) =>
    candidates.map((candidate) => async () => {
      const record = await runAttempt(runDir, pair, candidate);
      done += 1;
      console.log(`[${done}/${total}] ${candidate.id} / ${pair.id}`);
      return record;
    }),
  );

  const records = await runWithConcurrency(tasks, concurrency);
  return { metadata, records };
}
