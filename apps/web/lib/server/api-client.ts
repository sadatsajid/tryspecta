import 'server-only';

import { getOrSetGuestId } from './guest-cookie';

const DEFAULT_API_BASE_URL = 'http://localhost:3001';
const DEV_FETCH_RETRY_DELAYS_MS = [150, 300, 600, 1200] as const;

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(resolveApiErrorMessage(status, body));
    this.name = 'ApiRequestError';
  }
}

function getApiBaseUrl(): string {
  return process.env.API_BASE_URL ?? DEFAULT_API_BASE_URL;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function isConnectionRefusedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const maybeError = error as {
    code?: string;
    cause?: unknown;
    errors?: unknown[];
  };

  if (maybeError.code === 'ECONNREFUSED') {
    return true;
  }

  if (Array.isArray(maybeError.errors)) {
    return maybeError.errors.some(isConnectionRefusedError);
  }

  if (maybeError.cause) {
    return isConnectionRefusedError(maybeError.cause);
  }

  return false;
}

function shouldRetryRequest(options: ApiRequestOptions): boolean {
  if (process.env.NODE_ENV === 'production') {
    return false;
  }

  const method = (options.method ?? 'GET').toUpperCase();
  return method === 'GET' || method === 'HEAD';
}

function resolveApiErrorMessage(status: number, body: string): string {
  try {
    const parsed = JSON.parse(body) as { message?: string | string[] };
    if (typeof parsed.message === 'string') {
      return parsed.message;
    }
    if (Array.isArray(parsed.message) && parsed.message.length > 0) {
      return parsed.message[0] ?? `API request failed with status ${status}`;
    }
  } catch {
    // Fall through to raw body handling.
  }

  return body || `API request failed with status ${status}`;
}

interface ApiRequestOptions extends RequestInit {
  includeGuestId?: boolean;
  /** Bearer token for authenticated API routes (e.g. GET /users/me). */
  accessToken?: string;
}

export async function apiRequest(
  path: string,
  options: ApiRequestOptions = {}
): Promise<Response> {
  const headers = new Headers(options.headers);

  if (!headers.has('content-type') && options.body) {
    headers.set('content-type', 'application/json');
  }

  if (options.includeGuestId) {
    const guestId = await getOrSetGuestId();
    headers.set('x-guest-id', guestId);
  }

  if (options.accessToken) {
    headers.set('authorization', `Bearer ${options.accessToken}`);
  }

  const url = `${getApiBaseUrl()}${path}`;
  let lastError: unknown;
  const retryDelays = shouldRetryRequest(options)
    ? DEV_FETCH_RETRY_DELAYS_MS
    : [];

  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...options,
        headers,
        cache: options.cache ?? 'no-store'
      });

      if (!response.ok) {
        const body = await response.text();
        throw new ApiRequestError(response.status, body);
      }

      return response;
    } catch (error) {
      lastError = error;

      if (
        attempt === retryDelays.length ||
        error instanceof ApiRequestError ||
        !isConnectionRefusedError(error)
      ) {
        throw error;
      }

      await delay(retryDelays[attempt] ?? 0);
    }
  }

  throw lastError ?? new Error(`API request failed for ${url}`);
}
