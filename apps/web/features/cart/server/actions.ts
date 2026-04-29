'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentSessionUserId } from '@/features/auth/server/session';
import {
  addToCart,
  clearCart,
  removeCartItem,
  updateCartItem,
} from './cart-api';

function parseQuantity(value: FormDataEntryValue | null): number {
  const quantity = Number(value ?? 1);
  if (Number.isNaN(quantity) || quantity < 1 || quantity > 99) {
    return 1;
  }
  return Math.floor(quantity);
}

export async function addToCartAction(formData: FormData): Promise<void> {
  const productId = String(formData.get('productId') ?? '');
  const quantity = parseQuantity(formData.get('quantity'));

  if (!productId) {
    return;
  }

  await addToCart(productId, quantity);
  revalidatePath('/cart');
  revalidatePath('/checkout');
}

export async function buyNowAction(formData: FormData): Promise<void> {
  const productId = String(formData.get('productId') ?? '');
  const quantity = parseQuantity(formData.get('quantity'));

  if (!productId) {
    return;
  }

  const target = `/checkout?mode=buy-now&productId=${encodeURIComponent(productId)}&quantity=${quantity}`;
  const userId = await getCurrentSessionUserId();

  if (!userId) {
    redirect(`/login?callbackUrl=${encodeURIComponent(target)}`);
  }

  redirect(target);
}

export async function updateCartItemAction(formData: FormData): Promise<void> {
  const itemId = String(formData.get('itemId') ?? '');
  const quantity = parseQuantity(formData.get('quantity'));
  if (!itemId) {
    return;
  }

  await updateCartItem(itemId, quantity);
  revalidatePath('/cart');
  revalidatePath('/checkout');
}

export async function updateCartItemsAction(formData: FormData): Promise<void> {
  const updates: Array<Promise<unknown>> = [];

  for (const [key, value] of formData.entries()) {
    if (!key.startsWith('quantity:')) {
      continue;
    }

    const itemId = key.slice('quantity:'.length);
    if (!itemId) {
      continue;
    }

    updates.push(updateCartItem(itemId, parseQuantity(value)));
  }

  if (updates.length === 0) {
    return;
  }

  await Promise.all(updates);
  revalidatePath('/cart');
  revalidatePath('/checkout');
}

export async function removeCartItemAction(formData: FormData): Promise<void> {
  const itemId = String(
    formData.get('removeItemId') ?? formData.get('itemId') ?? '',
  );
  if (!itemId) {
    return;
  }

  await removeCartItem(itemId);
  revalidatePath('/cart');
  revalidatePath('/checkout');
}

export async function clearCartAction(): Promise<void> {
  await clearCart();
  revalidatePath('/cart');
  revalidatePath('/checkout');
}
