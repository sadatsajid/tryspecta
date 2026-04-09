import type { Metadata } from 'next';
import Link from 'next/link';
import { getCart } from '@/features/cart/server/cart-api';
import styles from './checkout-page.module.css';

export const metadata: Metadata = {
  title: 'Checkout | TrySpecta',
  description:
    'Review your cart and continue to account sign-in before payment.',
  alternates: {
    canonical: '/checkout'
  }
};

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(priceCents / 100);
}

export default async function CheckoutPage() {
  const { cart } = await getCart();

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Checkout</h1>
      <p className={styles.notice}>
        Guest cart is active. Sign-in gating before payment will be wired in the
        auth phase.
      </p>

      <section className={styles.summary}>
        <h2>Order Summary</h2>
        <p>Total items: {cart.totalItems}</p>
        <p>Subtotal: {formatPrice(cart.subtotalCents, cart.currency)}</p>
      </section>

      <div className={styles.actions}>
        <Link href="/login" className={styles.primary}>
          Sign in to continue
        </Link>
        <Link href="/cart" className={styles.secondary}>
          Back to cart
        </Link>
      </div>
    </main>
  );
}
