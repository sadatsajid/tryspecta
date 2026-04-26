'use client';

import Link from 'next/link';
import { addToCartAction } from '@/features/cart/server/actions';
import styles from './try-on-flow.module.css';

interface ResultViewProps {
  productId: string;
  productSlug: string;
  productName: string;
  resultUrl: string;
  sourceLabel: string;
  onRetry: () => void;
}

export function ResultView({
  productId,
  productSlug,
  productName,
  resultUrl,
  sourceLabel,
  onRetry,
}: ResultViewProps) {
  return (
    <section className={styles.resultCard}>
      <div className={styles.resultHeader}>
        <div>
          <p className={styles.eyebrow}>{sourceLabel}</p>
          <h2 className={styles.sectionTitle}>{productName} on you</h2>
        </div>
        <Link href="/history" className={styles.inlineLink}>
          View history
        </Link>
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={resultUrl} alt={`Try-on result for ${productName}`} className={styles.resultImage} />

      <div className={styles.resultActions}>
        <form action={addToCartAction} className={styles.resultForm}>
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="quantity" value="1" />
          <button type="submit" className={styles.primaryButton}>
            Add to cart
          </button>
        </form>
        <button type="button" onClick={onRetry} className={styles.secondaryButton}>
          Try another photo
        </button>
        <Link href={`/products/${productSlug}`} className={styles.inlineLink}>
          Back to product
        </Link>
      </div>
    </section>
  );
}
