import { redirect } from 'next/navigation';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { getCurrentSessionUserId } from '@/features/auth/server/session';
import {
  listTryOnResultsForCurrentRequest,
  listTryOnSourceImagesForCurrentRequest,
} from '@/features/try-on/server/try-on-api';
import styles from './history-page.module.css';

export default async function HistoryPage() {
  const userId = await getCurrentSessionUserId();
  if (!userId) {
    redirect('/login');
  }

  const [sourceImages, results] = await Promise.all([
    listTryOnSourceImagesForCurrentRequest(),
    listTryOnResultsForCurrentRequest(),
  ]);

  return (
    <>
      <MarketingHeader />
      <main className={styles.page}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Try-On Memory</p>
          <h1 className={styles.title}>Your saved photos and virtual try-ons</h1>
          <p className={styles.body}>
            One trusted portrait can carry you across the catalog. When a frame is already done,
            your result stays here so you do not pay for the same preview twice.
          </p>
        </header>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.emptyTitle}>Your photos</h2>
            <p className={styles.body}>These are the portraits you can reuse on future try-ons.</p>
          </div>

          {sourceImages.items.length === 0 ? (
            <section className={styles.emptyCard}>
              <h3 className={styles.emptyTitle}>No saved photos yet</h3>
              <p className={styles.body}>
                Your first successful upload will appear here and become your reusable default.
              </p>
            </section>
          ) : (
            <section className={styles.grid}>
              {sourceImages.items.map((item) => (
                <article key={item.id} className={styles.card}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.signedImageUrl}
                    alt="Saved try-on photo"
                    className={styles.image}
                  />
                  <div className={styles.cardBody}>
                    <h3 className={styles.cardTitle}>
                      {item.isDefault ? 'Default photo' : 'Saved photo'}
                    </h3>
                    <p className={styles.body}>
                      Last used {new Date(item.lastUsedAt).toLocaleString()}
                    </p>
                  </div>
                </article>
              ))}
            </section>
          )}
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.emptyTitle}>Your try-ons</h2>
            <p className={styles.body}>
              Generated results stay ready to revisit whenever you return to a frame.
            </p>
          </div>

          {results.items.length === 0 ? (
            <section className={styles.emptyCard}>
              <h3 className={styles.emptyTitle}>Nothing generated yet</h3>
              <p className={styles.body}>
                Run a try-on from any supported product page and your result will be kept here automatically.
              </p>
            </section>
          ) : (
            <section className={styles.grid}>
              {results.items.map((item) => (
                <article key={item.id} className={styles.card}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.signedResultUrl}
                    alt={`Saved try-on for ${item.productName}`}
                    className={styles.image}
                  />
                  <div className={styles.cardBody}>
                    <h3 className={styles.cardTitle}>{item.productName}</h3>
                    <p className={styles.body}>
                      Generated {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </article>
              ))}
            </section>
          )}
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
