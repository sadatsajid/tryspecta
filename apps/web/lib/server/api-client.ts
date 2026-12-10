import 'server-only';

import {
  apiFetchLogger,
  bodyInitForLog,
  isApiFetchDebugEnabled,
  normalizeForLog,
} from './api-fetch-logger';
import { getExistingGuestId, getOrSetGuestId } from './guest-cookie';

const DEFAULT_API_BASE_URL = 'http://localhost:3001';
const DEV_FETCH_RETRY_DELAYS_MS = [150, 300, 600, 1200] as const;

export class ApiRequestError extends Error {
  /** Stable machine-readable code from the API error body, when present. */
  public readonly code: string | null;

  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(resolveApiErrorMessage(status, body));
    this.name = 'ApiRequestError';
    this.code = resolveApiErrorCode(body);
  }
}

function resolveApiErrorCode(body: string): string | null {
  try {
    const parsed = JSON.parse(body) as { code?: unknown };
    return typeof parsed.code === 'string' ? parsed.code : null;
  } catch {
    return null;
  }
}

export class ApiConnectionError extends Error {
  constructor(public readonly url: string, options?: ErrorOptions) {
    super(
      `Failed to reach the API at ${url}. Make sure the backend is running and API_BASE_URL is correct.`,
      options,
    );
    this.name = 'ApiConnectionError';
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

/**
 * How the guest cart cookie is used for this request:
 * - `read`: send the existing guest id if the visitor has one; never set a
 *   cookie. Safe in Server Components.
 * - `ensure`: create the guest cookie when missing. Setting cookies is only
 *   allowed in Server Functions and Route Handlers, so use this only from
 *   code reached by those (e.g. cart mutations called by Server Actions).
 */
export type GuestIdMode = 'read' | 'ensure';

interface ApiRequestOptions extends RequestInit {
  guestId?: GuestIdMode;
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

  if (options.guestId) {
    const guestId =
      options.guestId === 'ensure'
        ? await getOrSetGuestId()
        : await getExistingGuestId();
    if (guestId) {
      headers.set('x-guest-id', guestId);
    }
  }

  if (options.accessToken) {
    headers.set('authorization', `Bearer ${options.accessToken}`);
  }

  const url = `${getApiBaseUrl()}${path}`;
  let lastError: unknown;
  const retryDelays = shouldRetryRequest(options)
    ? DEV_FETCH_RETRY_DELAYS_MS
    : [];

  const logApi = isApiFetchDebugEnabled();
  const method = (options.method ?? 'GET').toUpperCase();

  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      if (logApi && attempt === 0) {
        apiFetchLogger.debug({
          event: 'api_request',
          method,
          path,
          url,
          body: bodyInitForLog(options.body),
        });
      }

      const response = await fetch(url, {
        ...options,
        headers,
        cache: options.cache ?? 'no-store'
      });

      if (!response.ok) {
        const body = await response.text();
        if (logApi) {
          apiFetchLogger.debug({
            event: 'api_response_error',
            method,
            path,
            status: response.status,
            body: normalizeForLog(body),
          });
        }
        throw new ApiRequestError(response.status, body);
      }

      if (logApi) {
        const snapshot = await response.clone().text();
        apiFetchLogger.debug({
          event: 'api_response',
          method,
          path,
          status: response.status,
          body: normalizeForLog(snapshot),
        });
      }

      return response;
    } catch (error) {
      lastError = error;

      if (
        attempt === retryDelays.length ||
        error instanceof ApiRequestError ||
        !isConnectionRefusedError(error)
      ) {
        if (isConnectionRefusedError(error)) {
          throw new ApiConnectionError(url, { cause: error });
        }

        throw error;
      }

      await delay(retryDelays[attempt] ?? 0);
    }
  }

  throw lastError ?? new Error(`API request failed for ${url}`);
}
