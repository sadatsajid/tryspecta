import Link from 'next/link';
import styles from './try-on-load-error.module.css';

interface TryOnLoadErrorProps {
  productSlug: string;
}

/**
 * Shown when the try-on page cannot load its frame or saved photos. The cause
 * is logged on the server; users only see what they can do next.
 */
export function TryOnLoadError({ productSlug }: TryOnLoadErrorProps) {
  const tryOnHref = `/products/${encodeURIComponent(productSlug)}/try-on`;

  return (
    <section className={styles.card} aria-labelledby="try-on-load-error-title">
      <span className={styles.badge}>Virtual try-on</span>
      <h1 id="try-on-load-error-title" className={styles.title}>
        This frame didn&apos;t load
      </h1>
      <p className={styles.body}>
        Something went wrong on our side, not with your photos or credits.
        Try again in a moment.
      </p>
      <div className={styles.actions}>
        <Link href={tryOnHref} className={styles.primary} prefetch={false}>
          Try again
        </Link>
        <Link href="/products" className={styles.secondary}>
          Browse all frames
        </Link>
      </div>
    </section>
  );
}
