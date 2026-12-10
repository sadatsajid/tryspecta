import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { CartItemControls } from '@/features/cart/components/cart-item-controls';
import { updateCartItemsAction } from '@/features/cart/server/actions';
import { getCartIfPresent } from '@/features/cart/server/cart-api';
import styles from './cart-page.module.css';

export const metadata: Metadata = {
  title: 'Cart | TrySpecta',
  description: 'Review your selected eyewear before checkout.',
  alternates: {
    canonical: '/cart'
  }
};

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(priceCents / 100);
}

export default async function CartPage() {
  // No guest cookie yet means nothing was ever added: render an empty cart.
  // The cookie is created by the add-to-cart Server Action, not here.
  const cart = (await getCartIfPresent())?.cart;

  return (
    <>
      <MarketingHeader hideCartButton />
      <main className={styles.page}>
        <h1 className={styles.title}>Your Cart</h1>
        {!cart || cart.items.length === 0 ? (
          <section className={styles.empty}>
            <p>Your cart is empty.</p>
            <Link href="/products" className={styles.link}>
              Browse products
            </Link>
          </section>
        ) : (
          <form action={updateCartItemsAction} className={styles.layout}>
            <div className={styles.items}>
              {cart.items.map((item) => (
                <article key={item.id} className={styles.item}>
                  <div className={styles.imageWrap}>
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      fill
                      sizes="96px"
                      className={styles.image}
                    />
                  </div>
                  <div className={styles.itemDetails}>
                    <Link href={`/products/${item.slug}`} className={styles.itemName}>
                      {item.name}
                    </Link>
                    <p>{formatPrice(item.priceCents, item.currency)}</p>
                    <CartItemControls itemId={item.id} quantity={item.quantity} />
                  </div>
                </article>
              ))}
            </div>
            <aside className={styles.summary}>
              <h2>Summary</h2>
              <p>Total items: {cart.totalItems}</p>
              <p>Subtotal: {formatPrice(cart.subtotalCents, cart.currency)}</p>
              <button type="submit" className={styles.updateButton}>
                Save changes
              </button>
              <Link href="/checkout" className={styles.checkoutLink}>
                Proceed to checkout
              </Link>
            </aside>
          </form>
        )}
      </main>
      <MarketingFooter />
    </>
  );
}
