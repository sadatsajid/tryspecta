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

/**
 * Reads the visitor's cart without creating a guest cookie, so it is safe in
 * Server Components. Returns `null` when the visitor has no guest cookie yet
 * (nothing has been added to a cart).
 */
export async function getCartIfPresent(): Promise<CartResponse | null> {
  const guestId = await getExistingGuestId();
  if (!guestId) {
    return null;
  }

  const response = await apiRequest('/cart', {
    method: 'GET',
    guestId: 'read'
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
    guestId: 'ensure',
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
    guestId: 'ensure',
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
    guestId: 'ensure'
  });
  const payload: unknown = await response.json();
  return CartResponseSchema.parse(payload);
}

export async function clearCart(): Promise<CartResponse> {
  const response = await apiRequest('/cart/items', {
    method: 'DELETE',
    guestId: 'ensure'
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
    guestId: 'ensure',
    body: JSON.stringify({
      productId,
      quantity
    })
  });
  const payload: unknown = await response.json();
  return BuyNowResponseSchema.parse(payload);
}
