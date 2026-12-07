/**
 * Try-on provider evaluation. Runs a private set of selfie and frame pairs
 * through one or more generation candidates with the production prompt and
 * checks, then gates each candidate on failure rate, latency and human
 * ratings. See apps/api/eval/README.md.
 */
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { loadDotenv } from '../bootstrap/load-dotenv';
import { readGeminiApiKey } from '../config/try-on-env';
import { parseCandidate } from './eval.candidates';
import { loadDataset } from './eval.dataset';
import {
  buildContactSheet,
  buildMarkdownReport,
  buildRatingsTemplate,
} from './eval.report';
import { evalRunMetadataSchema, runEval } from './eval.run';
import {
  evalRecordSchema,
  evaluateGate,
  gateSchema,
  parseRatings,
  summarizeCandidate,
} from './eval.scoring';

const API_ROOT = resolve(__dirname, '..', '..');
const DEFAULT_MANIFEST = join(API_ROOT, 'eval-data', 'manifest.json');
const DEFAULT_OUT_DIR = join(API_ROOT, 'eval-out');
const DEFAULT_GATE = join(API_ROOT, 'eval', 'gate.json');
const DEFAULT_CONCURRENCY = 2;

const runFileSchema = z.object({
  metadata: evalRunMetadataSchema,
  records: z.array(evalRecordSchema),
});

const USAGE = `Usage:
  eval:try-on models
      List Gemini image models available to GEMINI_API_KEY.
  eval:try-on run --candidates <spec,...> [--manifest <path>] [--out <dir>] [--concurrency <n>] [--dry-run]
      spec is gemini:<model> or fal:<endpoint url>. One paid call per pair and candidate.
  eval:try-on gate --run <run dir> [--gate <path>]
      Score a run using its filled-in ratings.csv. Exits 1 if any candidate fails.`;

async function listModels(): Promise<void> {
  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',
    {
      headers: { 'x-goog-api-key': readGeminiApiKey() },
      signal: AbortSignal.timeout(15_000),
    },
  );
  if (!response.ok) {
    throw new Error(`Listing models failed: HTTP ${response.status}`);
  }

  const payload = z
    .object({
      models: z.array(
        z.object({
          name: z.string(),
          supportedGenerationMethods: z.array(z.string()).optional(),
        }),
      ),
    })
    .parse(await response.json());

  const imageModels = payload.models
    .filter(
      (model) =>
        model.name.includes('image') &&
        model.supportedGenerationMethods?.includes('generateContent'),
    )
    .map((model) => model.name.replace(/^models\//, ''));

  console.log(
    imageModels.length > 0
      ? imageModels.map((name) => `gemini:${name}`).join('\n')
      : 'No image models available to this key.',
  );
}

async function run(args: string[]): Promise<void> {
  const { values } = parseArgs({
    args,
    options: {
      candidates: { type: 'string' },
      manifest: { type: 'string', default: DEFAULT_MANIFEST },
      out: { type: 'string', default: DEFAULT_OUT_DIR },
      concurrency: { type: 'string', default: String(DEFAULT_CONCURRENCY) },
      'dry-run': { type: 'boolean', default: false },
    },
  });

  if (!values.candidates) {
    throw new Error(`--candidates is required.\n\n${USAGE}`);
  }

  const candidates = values.candidates.split(',').map(parseCandidate);
  if (
    new Set(candidates.map((candidate) => candidate.id)).size !==
    candidates.length
  ) {
    throw new Error('The same candidate is listed twice.');
  }

  const concurrency = Number(values.concurrency);
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error('--concurrency must be a positive integer.');
  }

  const pairs = await loadDataset(resolve(values.manifest));
  const calls = pairs.length * candidates.length;
  console.log(
    `${pairs.length} pairs × ${candidates.length} candidates = ${calls} paid generation calls.`,
  );

  if (values['dry-run']) {
    console.log('Dry run: dataset is valid, nothing was generated.');
    return;
  }

  const runDir = join(
    resolve(values.out),
    new Date().toISOString().replace(/[:.]/g, '-'),
  );
  const { metadata, records } = await runEval({
    runDir,
    pairs,
    candidates,
    concurrency,
  });

  await writeFile(
    join(runDir, 'run.json'),
    JSON.stringify({ metadata, records }, null, 2),
  );
  await writeFile(join(runDir, 'ratings.csv'), buildRatingsTemplate(records));
  await writeFile(
    join(runDir, 'contact-sheet.html'),
    buildContactSheet(metadata, pairs, records),
  );

  console.log(
    `\nRun written to ${runDir}\n` +
      'Next: open contact-sheet.html, fill in ratings.csv (1-5), then run:\n' +
      `  pnpm --filter @repo/api eval:try-on gate --run ${runDir}`,
  );
}

async function gate(args: string[]): Promise<boolean> {
  const { values } = parseArgs({
    args,
    options: {
      run: { type: 'string' },
      gate: { type: 'string', default: DEFAULT_GATE },
    },
  });

  if (!values.run) {
    throw new Error(`--run is required.\n\n${USAGE}`);
  }

  const runDir = resolve(values.run);
  const { metadata, records } = runFileSchema.parse(
    JSON.parse(await readFile(join(runDir, 'run.json'), 'utf8')),
  );
  const thresholds = gateSchema.parse(
    JSON.parse(await readFile(resolve(values.gate), 'utf8')),
  );
  const ratingsPath = join(runDir, 'ratings.csv');
  const ratings = existsSync(ratingsPath)
    ? parseRatings(await readFile(ratingsPath, 'utf8'))
    : new Map<string, number>();

  const summaries = metadata.candidates.map((candidate) =>
    summarizeCandidate(candidate.id, records, ratings),
  );
  const results = summaries.map((summary) => evaluateGate(summary, thresholds));
  const report = buildMarkdownReport(metadata, summaries, results);

  await writeFile(join(runDir, 'report.md'), report);
  console.log(report);
  return results.every((result) => result.passed);
}

async function main(): Promise<void> {
  loadDotenv(API_ROOT);
  const [command, ...rest] = process.argv.slice(2);

  switch (command) {
    case 'models':
      await listModels();
      return;
    case 'run':
      await run(rest);
      return;
    case 'gate':
      if (!(await gate(rest))) {
        process.exitCode = 1;
      }
      return;
    default:
      console.log(USAGE);
      process.exitCode = command ? 1 : 0;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
