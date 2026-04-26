import { redirect } from 'next/navigation';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { getCurrentSessionUserId } from '@/features/auth/server/session';
import { listSavedTryOnsForCurrentRequest } from '@/features/try-on/server/try-on-api';
import styles from './history-page.module.css';

export default async function HistoryPage() {
  const userId = await getCurrentSessionUserId();
  if (!userId) {
    redirect('/login');
  }

  const saved = await listSavedTryOnsForCurrentRequest();

  return (
    <>
      <MarketingHeader />
      <main className={styles.page}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Saved Try-Ons</p>
          <h1 className={styles.title}>Your saved virtual try-on results</h1>
          <p className={styles.body}>
            Save the renders you want to compare later. This keeps the prototype simple and gives
            you a history page without storing every raw attempt.
          </p>
        </header>

        {saved.items.length === 0 ? (
          <section className={styles.emptyCard}>
            <h2 className={styles.emptyTitle}>Nothing saved yet</h2>
            <p className={styles.body}>
              Run a try-on from any supported product page, then save the result once it looks good.
            </p>
          </section>
        ) : (
          <section className={styles.grid}>
            {saved.items.map((item) => (
              <article key={item.id} className={styles.card}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.signedResultUrl}
                  alt={`Saved try-on for ${item.productName}`}
                  className={styles.image}
                />
                <div className={styles.cardBody}>
                  <h2 className={styles.cardTitle}>{item.productName}</h2>
                  <p className={styles.body}>
                    Saved {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
      <MarketingFooter />
    </>
  );
}
