export class TryOnConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TryOnConfigError';
  }
}

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new TryOnConfigError(`${name} is required`);
  }

  return value;
}

export function readTryOnProvider(): 'gemini' | 'fal' {
  const provider = process.env.TRYON_PROVIDER?.trim().toLowerCase();

  if (provider === 'fal') {
    return 'fal';
  }

  return 'gemini';
}

const DEFAULT_PROVIDER_TIMEOUT_MS = 90_000;

export function readProviderTimeoutMs(): number {
  const raw = process.env.TRYON_PROVIDER_TIMEOUT_MS?.trim();
  if (!raw) {
    return DEFAULT_PROVIDER_TIMEOUT_MS;
  }

  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new TryOnConfigError(
      'TRYON_PROVIDER_TIMEOUT_MS must be a positive integer (milliseconds)',
    );
  }

  return value;
}

export type ResultCheckMode = 'off' | 'shadow' | 'enforce';

const RESULT_CHECK_MODES: readonly ResultCheckMode[] = [
  'off',
  'shadow',
  'enforce',
];

/**
 * `TRYON_RESULT_CHECK`: `shadow` (default) scores every result but never
 * blocks one, `enforce` regenerates once and then fails a result that does not
 * pass, `off` skips the check.
 */
export function readResultCheckMode(): ResultCheckMode {
  const raw = process.env.TRYON_RESULT_CHECK?.trim().toLowerCase();
  if (!raw) {
    return 'shadow';
  }

  const mode = RESULT_CHECK_MODES.find((candidate) => candidate === raw);
  if (!mode) {
    throw new TryOnConfigError(
      'TRYON_RESULT_CHECK must be one of off, shadow, enforce',
    );
  }

  return mode;
}

const DEFAULT_WORKER_CONCURRENCY = 2;

/** Try-on jobs one worker process runs at the same time. */
export function readWorkerConcurrency(): number {
  const raw = process.env.TRYON_WORKER_CONCURRENCY?.trim();
  if (!raw) {
    return DEFAULT_WORKER_CONCURRENCY;
  }

  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new TryOnConfigError(
      'TRYON_WORKER_CONCURRENCY must be a positive integer',
    );
  }

  return value;
}

/**
 * Whether the API process also runs try-on jobs. Meant for local development;
 * in production a separate worker process (dist/worker.js) runs them.
 */
export function readInlineWorkerEnabled(): boolean {
  const raw = process.env.TRYON_INLINE_WORKER?.trim().toLowerCase();
  if (!raw || raw === 'false') {
    return false;
  }

  if (raw === 'true') {
    return true;
  }

  throw new TryOnConfigError('TRYON_INLINE_WORKER must be true or false');
}

export function readGeminiApiKey(): string {
  return readRequiredEnv('GEMINI_API_KEY');
}

export function readGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash-image';
}

export function readGeminiCheckModel(): string {
  return process.env.GEMINI_CHECK_MODEL?.trim() || 'gemini-3.5-flash-lite';
}

export function readFalApiKey(): string {
  return readRequiredEnv('FAL_API_KEY');
}

export function readFalEndpointUrl(): string {
  return readRequiredEnv('FAL_ENDPOINT_URL');
}

export function readR2Config(): {
  accountId: string;
  bucketName: string;
  accessKeyId: string;
  secretAccessKey: string;
} {
  return {
    accountId: readRequiredEnv('R2_ACCOUNT_ID'),
    bucketName: readRequiredEnv('R2_BUCKET_NAME'),
    accessKeyId: readRequiredEnv('R2_ACCESS_KEY_ID'),
    secretAccessKey: readRequiredEnv('R2_SECRET_ACCESS_KEY'),
  };
}
