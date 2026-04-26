import 'server-only';

import type {
  CreateTryOnSourceImageRequest,
  CreateTryOnSourceImageResponse,
  CreateTryOnUploadUrlRequest,
  CreateTryOnUploadUrlResponse,
  DeleteTryOnResultResponse,
  DeleteTryOnSourceImageResponse,
  InitiateTryOnRequest,
  InitiateTryOnResponse,
  SetTryOnSourceImageDefaultResponse,
  TryOnJobResponse,
  TryOnResultsResponse,
  TryOnSourceImagesResponse,
} from '@repo/types';
import {
  CreateTryOnSourceImageRequestSchema,
  CreateTryOnSourceImageResponseSchema,
  CreateTryOnUploadUrlRequestSchema,
  CreateTryOnUploadUrlResponseSchema,
  DeleteTryOnResultResponseSchema,
  DeleteTryOnSourceImageResponseSchema,
  InitiateTryOnRequestSchema,
  InitiateTryOnResponseSchema,
  SetTryOnSourceImageDefaultResponseSchema,
  TryOnJobResponseSchema,
  TryOnResultsResponseSchema,
  TryOnSourceImagesResponseSchema,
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

export async function createTryOnSourceImageForCurrentRequest(
  input: CreateTryOnSourceImageRequest,
): Promise<CreateTryOnSourceImageResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const payload = CreateTryOnSourceImageRequestSchema.parse(input);
  const response = await apiRequest('/try-on/source-images', {
    method: 'POST',
    accessToken,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  return CreateTryOnSourceImageResponseSchema.parse(await response.json());
}

export async function listTryOnSourceImagesForCurrentRequest(): Promise<TryOnSourceImagesResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const response = await apiRequest('/try-on/source-images', {
    method: 'GET',
    accessToken,
    cache: 'no-store',
  });

  return TryOnSourceImagesResponseSchema.parse(await response.json());
}

export async function setDefaultTryOnSourceImageForCurrentRequest(
  sourceImageId: string,
): Promise<SetTryOnSourceImageDefaultResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const response = await apiRequest(`/try-on/source-images/${sourceImageId}/default`, {
    method: 'PATCH',
    accessToken,
    cache: 'no-store',
  });

  return SetTryOnSourceImageDefaultResponseSchema.parse(await response.json());
}

export async function deleteTryOnSourceImageForCurrentRequest(
  sourceImageId: string,
): Promise<DeleteTryOnSourceImageResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const response = await apiRequest(`/try-on/source-images/${sourceImageId}`, {
    method: 'DELETE',
    accessToken,
    cache: 'no-store',
  });

  return DeleteTryOnSourceImageResponseSchema.parse(await response.json());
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

export async function listTryOnResultsForCurrentRequest(): Promise<TryOnResultsResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const response = await apiRequest('/try-on/results', {
    method: 'GET',
    accessToken,
    cache: 'no-store',
  });

  return TryOnResultsResponseSchema.parse(await response.json());
}

export async function deleteTryOnResultForCurrentRequest(
  resultId: string,
): Promise<DeleteTryOnResultResponse> {
  const accessToken = await getAccessTokenForCurrentRequest();
  const response = await apiRequest(`/try-on/results/${resultId}`, {
    method: 'DELETE',
    accessToken,
    cache: 'no-store',
  });

  return DeleteTryOnResultResponseSchema.parse(await response.json());
}
