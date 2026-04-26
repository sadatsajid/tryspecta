import 'server-only';

import type {
  CreateTryOnUploadUrlRequest,
  CreateTryOnUploadUrlResponse,
  InitiateTryOnRequest,
  InitiateTryOnResponse,
  SaveTryOnResponse,
  SavedTryOnsResponse,
  TryOnJobResponse,
} from '@repo/types';
import {
  CreateTryOnUploadUrlRequestSchema,
  CreateTryOnUploadUrlResponseSchema,
  InitiateTryOnRequestSchema,
  InitiateTryOnResponseSchema,
  SaveTryOnResponseSchema,
  SavedTryOnsResponseSchema,
  TryOnJobResponseSchema,
} from '@repo/validators';
import { getCurrentSessionUserId } from '@/features/auth/server/session';
import { apiRequest } from '@/lib/server/api-client';
import { createInternalApiAccessToken } from '@/lib/server/internal-api-jwt';

async function getAccessTokenForCurrentRequest(): Promise<string> {
  const userId = await getCurrentSessionUserId();
  if (!userId) {
    throw new Error('Unauthorized');
  }

  return createInternalApiAccessToken(userId);
}

export async function createTryOnUploadUrlForCurrentRequest(
  input: CreateTryOnUploadUrlRequest,
): Promise<CreateTryOnUploadUrlResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const payload = CreateTryOnUploadUrlRequestSchema.parse(input);
  const response = await apiRequest('/try-on/upload-url', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  return CreateTryOnUploadUrlResponseSchema.parse(await response.json());
}

export async function initiateTryOnForCurrentRequest(
  input: InitiateTryOnRequest,
): Promise<InitiateTryOnResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const payload = InitiateTryOnRequestSchema.parse(input);
  const response = await apiRequest('/try-on/initiate', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  return InitiateTryOnResponseSchema.parse(await response.json());
}

export async function getTryOnJobForCurrentRequest(jobId: string): Promise<TryOnJobResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const response = await apiRequest(`/try-on/${jobId}`, {
    method: 'GET',
    accessToken,
    cache: 'no-store',
  });

  return TryOnJobResponseSchema.parse(await response.json());
}

export async function saveTryOnForCurrentRequest(jobId: string): Promise<SaveTryOnResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const response = await apiRequest(`/try-on/${jobId}/save`, {
    method: 'POST',
    accessToken,
    cache: 'no-store',
  });

  return SaveTryOnResponseSchema.parse(await response.json());
}

export async function listSavedTryOnsForCurrentRequest(): Promise<SavedTryOnsResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const response = await apiRequest('/try-on/saved', {
    method: 'GET',
    accessToken,
    cache: 'no-store',
  });

  return SavedTryOnsResponseSchema.parse(await response.json());
}
