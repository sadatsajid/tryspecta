'use server';

import { redirect } from 'next/navigation';
import { getCurrentSessionUserId } from '@/features/auth/server/session';
import {
  createCheckoutSessionForBuyNow,
  createCheckoutSessionFromCart,
} from './checkout-api';

function buildCheckoutUrl(params: {
  cancelled?: boolean;
  error?: string;
  mode?: 'buy-now';
  productId?: string;
  promoCode?: string;
  quantity?: number;
}): string {
  const searchParams = new URLSearchParams();

  if (params.mode === 'buy-now' && params.productId) {
    searchParams.set('mode', 'buy-now');
    searchParams.set('productId', params.productId);
    searchParams.set('quantity', String(params.quantity ?? 1));
  }

  if (params.promoCode) {
    searchParams.set('promoCode', params.promoCode);
  }

  if (params.cancelled) {
    searchParams.set('cancelled', '1');
  }

  if (params.error) {
    searchParams.set('error', params.error);
  }

  const query = searchParams.toString();
  return query ? `/checkout?${query}` : '/checkout';
}

function parseQuantity(value: FormDataEntryValue | null): number {
  const quantity = Number(value ?? 1);
  if (Number.isNaN(quantity) || quantity < 1 || quantity > 99) {
    return 1;
  }

  return Math.floor(quantity);
}

export async function beginCheckoutAction(formData: FormData): Promise<void> {
  const mode = String(formData.get('mode') ?? 'cart');
  const productId = String(formData.get('productId') ?? '');
  const quantity = parseQuantity(formData.get('quantity'));
  const promoCode = String(formData.get('promoCode') ?? '').trim() || undefined;
  const userId = await getCurrentSessionUserId();

  const fallbackUrl =
    mode === 'buy-now' && productId
      ? buildCheckoutUrl({
          mode: 'buy-now',
          productId,
          quantity,
          promoCode,
        })
      : buildCheckoutUrl({
          promoCode,
        });

  if (!userId) {
    redirect(`/login?callbackUrl=${encodeURIComponent(fallbackUrl)}`);
  }

  try {
    const result =
      mode === 'buy-now' && productId
        ? await createCheckoutSessionForBuyNow(productId, quantity, promoCode)
        : await createCheckoutSessionFromCart(promoCode);

    redirect(result.checkoutUrl);
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to start checkout right now.';

    redirect(
      mode === 'buy-now' && productId
        ? buildCheckoutUrl({
            mode: 'buy-now',
            productId,
            quantity,
            promoCode,
            error: message,
          })
        : buildCheckoutUrl({
            promoCode,
            error: message,
          }),
    );
  }
}
