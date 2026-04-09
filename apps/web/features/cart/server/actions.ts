'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { addToCart, buyNow, removeCartItem, updateCartItem } from './cart-api';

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

  const result = await buyNow(productId, quantity);
  revalidatePath('/cart');
  revalidatePath('/checkout');
  redirect(result.checkoutUrl);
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

export async function removeCartItemAction(formData: FormData): Promise<void> {
  const itemId = String(formData.get('itemId') ?? '');
  if (!itemId) {
    return;
  }

  await removeCartItem(itemId);
  revalidatePath('/cart');
  revalidatePath('/checkout');
}
