import { readProviderTimeoutMs } from '../../config/try-on-env';
import { GenerationProviderError } from './generation.types';

const MAX_DETAIL_LENGTH = 500;

function truncate(value: string): string {
  return value.length > MAX_DETAIL_LENGTH
    ? `${value.slice(0, MAX_DETAIL_LENGTH)}…`
    : value;
}

function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  );
}

/**
 * `fetch` for generation providers: enforces the provider timeout and turns
 * transport and HTTP failures into a `GenerationProviderError`.
 */
export async function providerFetch(
  provider: string,
  url: string,
  init: RequestInit,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(readProviderTimeoutMs()),
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      throw new GenerationProviderError(
        provider,
        'timeout',
        `no response within ${readProviderTimeoutMs()}ms`,
      );
    }

    throw new GenerationProviderError(
      provider,
      'unavailable',
      error instanceof Error ? error.message : 'network error',
    );
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const kind =
      response.status === 429 || response.status >= 500
        ? 'unavailable'
        : 'refused';
    throw new GenerationProviderError(
      provider,
      kind,
      `HTTP ${response.status}: ${truncate(body || response.statusText)}`,
    );
  }

  return response;
}

/**
 * Reads a response body, mapping a timeout while streaming to the same error
 * kind as a timeout before headers arrived.
 */
export async function readProviderBody<T>(
  provider: string,
  read: () => Promise<T>,
): Promise<T> {
  try {
    return await read();
  } catch (error) {
    if (isTimeoutError(error)) {
      throw new GenerationProviderError(
        provider,
        'timeout',
        'response body not received in time',
      );
    }

    throw new GenerationProviderError(
      provider,
      'refused',
      `unreadable response: ${error instanceof Error ? error.message : 'unknown'}`,
    );
  }
}
