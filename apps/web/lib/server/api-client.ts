import 'server-only';

import { getOrSetGuestId } from './guest-cookie';

const DEFAULT_API_BASE_URL = 'http://localhost:3001';

function getApiBaseUrl(): string {
  return process.env.API_BASE_URL ?? DEFAULT_API_BASE_URL;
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

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
    cache: options.cache ?? 'no-store'
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`API request failed (${response.status}): ${body}`);
  }

  return response;
}
