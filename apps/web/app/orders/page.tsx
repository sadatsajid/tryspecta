import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/features/auth/server/session';
import { getOrders } from '@/features/orders/server/orders-api';
import styles from './orders-page.module.css';

export const metadata: Metadata = {
  title: 'Orders | TrySpecta',
  description: 'Browse your recent eyewear orders and payment history.',
};

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(priceCents / 100);
}

export default async function OrdersPage() {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/orders');
  }

  const { items } = await getOrders();

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Orders</h1>
      {items.length === 0 ? (
        <section className={styles.empty}>
          <p>No orders yet.</p>
          <Link href="/products" className={styles.secondary}>
            Browse eyewear
          </Link>
        </section>
      ) : (
        <section className={styles.list}>
          {items.map((order) => (
            <article key={order.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <p className={styles.kicker}>Paid order</p>
                  <h2 className={styles.orderId}>#{order.id.slice(0, 8)}</h2>
                </div>
                <p className={styles.total}>
                  {formatPrice(order.totalCents, order.currency)}
                </p>
              </div>
              <p className={styles.meta}>
                {new Date(order.placedAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}{' '}
                · {order.items.length} item{order.items.length === 1 ? '' : 's'}
              </p>
              <div className={styles.items}>
                {order.items.map((item) => (
                  <div key={item.id} className={styles.item}>
                    <span>{item.name}</span>
                    <span>
                      Qty {item.quantity} ·{' '}
                      {formatPrice(item.unitPriceCents, item.currency)}
                    </span>
                  </div>
                ))}
              </div>
              <Link href={`/orders/${order.id}`} className={styles.primary}>
                View details
              </Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
