import 'server-only';

import type {
  OrderByCheckoutSessionResponse,
  OrderDetailResponse,
  OrdersListResponse,
} from '@repo/types';
import {
  OrderByCheckoutSessionResponseSchema,
  OrderDetailResponseSchema,
  OrdersListResponseSchema,
} from '@repo/validators';
import { getCurrentSessionUserId } from '@/features/auth/server/session';
import { apiRequest } from '@/lib/server/api-client';
import { createInternalApiAccessToken } from '@/lib/server/internal-api-jwt';

async function requireAccessToken(): Promise<string> {
  const userId = await getCurrentSessionUserId();
  if (!userId) {
    throw new Error('Unauthorized');
  }

  return createInternalApiAccessToken(userId);
}

export async function getOrders(): Promise<OrdersListResponse> {
  const accessToken = await requireAccessToken();
  const response = await apiRequest('/orders', {
    method: 'GET',
    accessToken,
  });
  const json: unknown = await response.json();
  return OrdersListResponseSchema.parse(json);
}

export async function getOrder(orderId: string): Promise<OrderDetailResponse> {
  const accessToken = await requireAccessToken();
  const response = await apiRequest(`/orders/${orderId}`, {
    method: 'GET',
    accessToken,
  });
  const json: unknown = await response.json();
  return OrderDetailResponseSchema.parse(json);
}

export async function getOrderByCheckoutSessionId(
  sessionId: string,
): Promise<OrderByCheckoutSessionResponse> {
  const accessToken = await requireAccessToken();
  const response = await apiRequest(
    `/orders/by-checkout-session/${sessionId}`,
    {
      method: 'GET',
      accessToken,
    },
  );
  const json: unknown = await response.json();
  return OrderByCheckoutSessionResponseSchema.parse(json);
}
