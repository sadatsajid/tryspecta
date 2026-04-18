import 'server-only';

import type {
  CheckoutPreviewResponse,
  CreateCheckoutSessionResponse,
} from '@repo/types';
import {
  CheckoutPreviewResponseSchema,
  CreateCheckoutSessionResponseSchema,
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

export async function getCheckoutPreviewFromCart(
  promoCode?: string,
): Promise<CheckoutPreviewResponse> {
  const accessToken = await requireAccessToken();
  const response = await apiRequest('/checkout/preview/from-cart', {
    method: 'POST',
    accessToken,
    includeGuestId: true,
    body: JSON.stringify(promoCode ? { promoCode } : {}),
  });
  const json: unknown = await response.json();
  return CheckoutPreviewResponseSchema.parse(json);
}

export async function getCheckoutPreviewForBuyNow(
  productId: string,
  quantity: number,
  promoCode?: string,
): Promise<CheckoutPreviewResponse> {
  const accessToken = await requireAccessToken();
  const response = await apiRequest('/checkout/preview/buy-now', {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      productId,
      quantity,
      ...(promoCode ? { promoCode } : {}),
    }),
  });
  const json: unknown = await response.json();
  return CheckoutPreviewResponseSchema.parse(json);
}

export async function createCheckoutSessionFromCart(
  promoCode?: string,
): Promise<CreateCheckoutSessionResponse> {
  const accessToken = await requireAccessToken();
  const response = await apiRequest('/checkout/session/from-cart', {
    method: 'POST',
    accessToken,
    includeGuestId: true,
    body: JSON.stringify(promoCode ? { promoCode } : {}),
  });
  const json: unknown = await response.json();
  return CreateCheckoutSessionResponseSchema.parse(json);
}

export async function createCheckoutSessionForBuyNow(
  productId: string,
  quantity: number,
  promoCode?: string,
): Promise<CreateCheckoutSessionResponse> {
  const accessToken = await requireAccessToken();
  const response = await apiRequest('/checkout/session/buy-now', {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      productId,
      quantity,
      ...(promoCode ? { promoCode } : {}),
    }),
  });
  const json: unknown = await response.json();
  return CreateCheckoutSessionResponseSchema.parse(json);
}
