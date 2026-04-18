import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { getCurrentSession } from '@/features/auth/server/session';
import { beginCheckoutAction } from '@/features/checkout/server/actions';
import {
  getCheckoutPreviewForBuyNow,
  getCheckoutPreviewFromCart,
} from '@/features/checkout/server/checkout-api';
import styles from './checkout-page.module.css';

export const metadata: Metadata = {
  title: 'Checkout | TrySpecta',
  description:
    'Review your order before continuing to secure payment through Stripe.',
  alternates: {
    canonical: '/checkout',
  },
};

interface CheckoutPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function buildCurrentUrl(
  params: Record<string, string | string[] | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const resolved = getSearchParam(value);
    if (resolved) {
      search.set(key, resolved);
    }
  }

  const query = search.toString();
  return query ? `/checkout?${query}` : '/checkout';
}

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(priceCents / 100);
}

export default async function CheckoutPage({
  searchParams,
}: CheckoutPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(buildCurrentUrl(resolvedParams))}`,
    );
  }

  const mode = getSearchParam(resolvedParams.mode);
  const productId = getSearchParam(resolvedParams.productId);
  const quantity = Number(getSearchParam(resolvedParams.quantity) ?? '1');
  const promoCode = getSearchParam(resolvedParams.promoCode) ?? undefined;
  const cancelled = getSearchParam(resolvedParams.cancelled) === '1';
  const error = getSearchParam(resolvedParams.error);

  const preview =
    mode === 'buy-now' && productId
      ? await getCheckoutPreviewForBuyNow(productId, quantity, promoCode)
      : await getCheckoutPreviewFromCart(promoCode);

  const checkout = preview.checkout;
  const isBuyNow = mode === 'buy-now' && productId;

  return (
    <>
      <MarketingHeader hideCartButton />
      <main className={styles.page}>
        <h1 className={styles.title}>Checkout</h1>
        <p className={styles.notice}>
          Stripe handles secure payment, shipping selection, and final tax
          calculation after you confirm this order.
        </p>
        {cancelled ? (
          <p className={styles.info}>
            Checkout was canceled. Your order details are still ready below.
          </p>
        ) : null}
        {error ? <p className={styles.error}>{error}</p> : null}

        {checkout.items.length === 0 ? (
          <section className={styles.empty}>
            <p>Your cart is empty.</p>
            <Link href="/products" className={styles.secondary}>
              Browse products
            </Link>
          </section>
        ) : (
          <div className={styles.layout}>
            <section className={styles.items}>
              <h2 className={styles.sectionTitle}>
                {isBuyNow ? 'Buy Now' : 'Order Summary'}
              </h2>
              {checkout.items.map((item) => (
                <article key={item.id} className={styles.item}>
                  <div>
                    <p className={styles.itemName}>{item.name}</p>
                    <p className={styles.itemMeta}>
                      Qty {item.quantity} ·{' '}
                      {formatPrice(item.priceCents, item.currency)}
                    </p>
                  </div>
                  <p className={styles.itemTotal}>
                    {formatPrice(item.priceCents * item.quantity, item.currency)}
                  </p>
                </article>
              ))}

              <form method="GET" className={styles.promoForm}>
                {isBuyNow ? (
                  <>
                    <input type="hidden" name="mode" value="buy-now" />
                    <input type="hidden" name="productId" value={productId} />
                    <input type="hidden" name="quantity" value={String(quantity)} />
                  </>
                ) : null}
                <label className={styles.label} htmlFor="promoCode">
                  Promo code
                </label>
                <div className={styles.promoRow}>
                  <input
                    id="promoCode"
                    name="promoCode"
                    defaultValue={promoCode}
                    placeholder="WELCOME10"
                    className={styles.input}
                  />
                  <button type="submit" className={styles.secondary}>
                    Apply
                  </button>
                </div>
              </form>

              <div className={styles.shipping}>
                <h3 className={styles.shippingTitle}>Shipping options at payment</h3>
                {checkout.shippingOptions.map((option) => (
                  <div key={option.id} className={styles.shippingOption}>
                    <div>
                      <p className={styles.shippingLabel}>{option.label}</p>
                      <p className={styles.shippingMeta}>{option.description}</p>
                    </div>
                    <p className={styles.shippingAmount}>
                      {formatPrice(option.amountCents, option.currency)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <aside className={styles.summary}>
              <h2 className={styles.sectionTitle}>Payment Summary</h2>
              <div className={styles.summaryRow}>
                <span>Subtotal</span>
                <span>{formatPrice(checkout.subtotalCents, checkout.currency)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Discount</span>
                <span>
                  {checkout.discountCents > 0
                    ? `-${formatPrice(checkout.discountCents, checkout.currency)}`
                    : formatPrice(0, checkout.currency)}
                </span>
              </div>
              <div className={styles.summaryRow}>
                <span>Shipping</span>
                <span>Selected at payment</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Tax</span>
                <span>Calculated at payment</span>
              </div>
              <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                <span>Estimated total</span>
                <span>{formatPrice(checkout.totalCents, checkout.currency)}</span>
              </div>

              <form action={beginCheckoutAction} className={styles.checkoutForm}>
                <input type="hidden" name="mode" value={isBuyNow ? 'buy-now' : 'cart'} />
                {isBuyNow ? (
                  <>
                    <input type="hidden" name="productId" value={productId} />
                    <input type="hidden" name="quantity" value={String(quantity)} />
                  </>
                ) : null}
                <input type="hidden" name="promoCode" value={promoCode ?? ''} />
                <button type="submit" className={styles.primary}>
                  Continue to secure payment
                </button>
              </form>
              <p className={styles.caption}>
                Shipping address collection, shipping selection, and final tax are
                handled on Stripe right before payment.
              </p>
              <Link
                href={isBuyNow ? `/products/${checkout.items[0]?.slug ?? ''}` : '/cart'}
                className={styles.secondary}
              >
                {isBuyNow ? 'Back to product' : 'Back to cart'}
              </Link>
            </aside>
          </div>
        )}
      </main>
      <MarketingFooter />
    </>
  );
}
