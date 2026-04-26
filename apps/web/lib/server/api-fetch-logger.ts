import 'server-only';

import pino from 'pino';

const MAX_LOG_CHARS = 12_000;

/** Dev on by default; prod only when API_DEBUG_LOG=true. */
export function isApiFetchDebugEnabled(): boolean {
  if (process.env.API_DEBUG_LOG === 'true') {
    return true;
  }
  if (process.env.API_DEBUG_LOG === 'false') {
    return false;
  }
  return process.env.NODE_ENV !== 'production';
}

const logger = pino({
  name: 'web-api-fetch',
  level: process.env.LOG_LEVEL ?? 'debug',
});

function truncate(raw: string): { value: string; truncated: boolean } {
  if (raw.length <= MAX_LOG_CHARS) {
    return { value: raw, truncated: false };
  }
  return { value: raw.slice(0, MAX_LOG_CHARS), truncated: true };
}

export function normalizeForLog(raw: string): unknown {
  const { value, truncated } = truncate(raw);
  try {
    const parsed: unknown = JSON.parse(value);
    return truncated ? { truncated: true, preview: parsed } : parsed;
  } catch {
    return truncated ? { truncated: true, preview: value } : value;
  }
}

export function bodyInitForLog(body: BodyInit | null | undefined): unknown {
  if (body == null || body === '') {
    return undefined;
  }
  if (typeof body === 'string') {
    return normalizeForLog(body);
  }
  if (body instanceof URLSearchParams) {
    return Object.fromEntries(body.entries());
  }
  return `[${body.constructor?.name ?? 'BodyInit'}]`;
}

export const apiFetchLogger = logger;
