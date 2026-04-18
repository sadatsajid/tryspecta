import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/features/auth/server/session';
import { getOrder } from '@/features/orders/server/orders-api';
import styles from './order-detail-page.module.css';

export const metadata: Metadata = {
  title: 'Order Details | TrySpecta',
  description: 'Inspect the pricing and shipping details for a TrySpecta order.',
};

interface OrderDetailPageProps {
  params: Promise<{
    orderId: string;
  }>;
}

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(priceCents / 100);
}

export default async function OrderDetailPage({
  params,
}: OrderDetailPageProps) {
  const resolved = await params;
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/orders/${resolved.orderId}`)}`,
    );
  }

  const { order } = await getOrder(resolved.orderId);

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div>
          <p className={styles.kicker}>Paid order</p>
          <h1 className={styles.title}>Order #{order.id.slice(0, 8)}</h1>
        </div>
        <Link href="/orders" className={styles.secondary}>
          Back to orders
        </Link>
      </div>

      <div className={styles.layout}>
        <section className={styles.card}>
          <h2 className={styles.sectionTitle}>Items</h2>
          <div className={styles.items}>
            {order.items.map((item) => (
              <article key={item.id} className={styles.item}>
                <div>
                  <p className={styles.itemName}>{item.name}</p>
                  <p className={styles.itemMeta}>
                    Qty {item.quantity} ·{' '}
                    {formatPrice(item.unitPriceCents, item.currency)}
                  </p>
                </div>
                <p className={styles.itemTotal}>
                  {formatPrice(item.unitPriceCents * item.quantity, item.currency)}
                </p>
              </article>
            ))}
          </div>
        </section>

        <aside className={styles.card}>
          <h2 className={styles.sectionTitle}>Summary</h2>
          <div className={styles.summaryRow}>
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotalCents, order.currency)}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Discount</span>
            <span>
              {order.discountCents > 0
                ? `-${formatPrice(order.discountCents, order.currency)}`
                : formatPrice(0, order.currency)}
            </span>
          </div>
          <div className={styles.summaryRow}>
            <span>Shipping</span>
            <span>{formatPrice(order.shippingCents, order.currency)}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Tax</span>
            <span>{formatPrice(order.taxCents, order.currency)}</span>
          </div>
          <div className={`${styles.summaryRow} ${styles.totalRow}`}>
            <span>Total</span>
            <span>{formatPrice(order.totalCents, order.currency)}</span>
          </div>
          <div className={styles.shippingBlock}>
            <h3 className={styles.shippingTitle}>Shipping</h3>
            <p className={styles.shippingText}>
              {order.shippingOptionLabel ?? 'Selected at checkout'}
            </p>
            {order.shippingAddress ? (
              <address className={styles.address}>
                {order.shippingAddress.name ? (
                  <span>{order.shippingAddress.name}</span>
                ) : null}
                {order.shippingAddress.line1 ? (
                  <span>{order.shippingAddress.line1}</span>
                ) : null}
                {order.shippingAddress.line2 ? (
                  <span>{order.shippingAddress.line2}</span>
                ) : null}
                {order.shippingAddress.city ||
                order.shippingAddress.state ||
                order.shippingAddress.postalCode ? (
                  <span>
                    {[
                      order.shippingAddress.city,
                      order.shippingAddress.state,
                      order.shippingAddress.postalCode,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                ) : null}
                {order.shippingAddress.country ? (
                  <span>{order.shippingAddress.country}</span>
                ) : null}
              </address>
            ) : null}
          </div>
        </aside>
      </div>
    </main>
  );
}
