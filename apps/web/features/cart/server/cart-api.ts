import 'server-only';

import type {
  BuyNowResponse,
  CartResponse
} from '@repo/types';
import {
  BuyNowResponseSchema,
  CartResponseSchema
} from '@repo/validators';
import { apiRequest } from '@/lib/server/api-client';
import { getExistingGuestId } from '@/lib/server/guest-cookie';

export async function getCart(): Promise<CartResponse> {
  const response = await apiRequest('/cart', {
    method: 'GET',
    includeGuestId: true
  });
  const payload: unknown = await response.json();
  return CartResponseSchema.parse(payload);
}

export async function getCartIfPresent(): Promise<CartResponse | null> {
  const guestId = await getExistingGuestId();
  if (!guestId) {
    return null;
  }

  const response = await apiRequest('/cart', {
    method: 'GET',
    includeGuestId: true
  });
  const payload: unknown = await response.json();
  return CartResponseSchema.parse(payload);
}

export async function addToCart(
  productId: string,
  quantity: number
): Promise<CartResponse> {
  const response = await apiRequest('/cart/items', {
    method: 'POST',
    includeGuestId: true,
    body: JSON.stringify({
      productId,
      quantity
    })
  });
  const payload: unknown = await response.json();
  return CartResponseSchema.parse(payload);
}

export async function updateCartItem(
  itemId: string,
  quantity: number
): Promise<CartResponse> {
  const response = await apiRequest(`/cart/items/${itemId}`, {
    method: 'PATCH',
    includeGuestId: true,
    body: JSON.stringify({
      quantity
    })
  });
  const payload: unknown = await response.json();
  return CartResponseSchema.parse(payload);
}

export async function removeCartItem(itemId: string): Promise<CartResponse> {
  const response = await apiRequest(`/cart/items/${itemId}`, {
    method: 'DELETE',
    includeGuestId: true
  });
  const payload: unknown = await response.json();
  return CartResponseSchema.parse(payload);
}

export async function clearCart(): Promise<CartResponse> {
  const response = await apiRequest('/cart/items', {
    method: 'DELETE',
    includeGuestId: true
  });
  const payload: unknown = await response.json();
  return CartResponseSchema.parse(payload);
}

export async function buyNow(
  productId: string,
  quantity: number
): Promise<BuyNowResponse> {
  const response = await apiRequest('/cart/buy-now', {
    method: 'POST',
    includeGuestId: true,
    body: JSON.stringify({
      productId,
      quantity
    })
  });
  const payload: unknown = await response.json();
  return BuyNowResponseSchema.parse(payload);
}
