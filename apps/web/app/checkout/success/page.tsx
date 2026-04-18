import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/features/auth/server/session';
import { getOrderByCheckoutSessionId } from '@/features/orders/server/orders-api';
import styles from './success-page.module.css';

export const metadata: Metadata = {
  title: 'Order Confirmation | TrySpecta',
  description: 'Review the status of your completed TrySpecta order.',
};

interface CheckoutSuccessPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(priceCents / 100);
}

export default async function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const sessionId = getSearchParam(resolvedParams.session_id);
  const session = await getCurrentSession();

  if (!session?.user?.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(
        `/checkout/success?session_id=${encodeURIComponent(sessionId ?? '')}`,
      )}`,
    );
  }

  if (!sessionId) {
    redirect('/orders');
  }

  const result = await getOrderByCheckoutSessionId(sessionId);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Order status</h1>
      {result.status === 'processing' ? (
        <section className={styles.card}>
          <p className={styles.body}>
            Payment completed. We&apos;re finalizing your order record now, which
            usually takes only a moment.
          </p>
          <div className={styles.actions}>
            <Link href="/orders" className={styles.primary}>
              View order history
            </Link>
            <Link href="/products" className={styles.secondary}>
              Continue shopping
            </Link>
          </div>
        </section>
      ) : (
        <section className={styles.card}>
          <p className={styles.kicker}>Payment received</p>
          <h2 className={styles.heading}>Order #{result.order?.id.slice(0, 8)}</h2>
          <p className={styles.body}>
            A confirmation snapshot is ready and your order has been added to your
            account history.
          </p>
          <div className={styles.summary}>
            <div className={styles.row}>
              <span>Total</span>
              <span>
                {formatPrice(
                  result.order?.totalCents ?? 0,
                  result.order?.currency ?? 'USD',
                )}
              </span>
            </div>
            <div className={styles.row}>
              <span>Items</span>
              <span>{result.order?.items.length ?? 0}</span>
            </div>
          </div>
          <div className={styles.actions}>
            <Link
              href={`/orders/${result.order?.id ?? ''}`}
              className={styles.primary}
            >
              Open order details
            </Link>
            <Link href="/orders" className={styles.secondary}>
              View all orders
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
