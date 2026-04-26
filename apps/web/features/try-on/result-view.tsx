'use client';

import Link from 'next/link';
import { addToCartAction } from '@/features/cart/server/actions';
import styles from './try-on-flow.module.css';

interface ResultViewProps {
  jobId: string;
  productId: string;
  productSlug: string;
  productName: string;
  resultUrl: string;
  saveState: 'idle' | 'saving' | 'saved';
  onRetry: () => void;
  onSave: () => void;
}

export function ResultView({
  jobId,
  productId,
  productSlug,
  productName,
  resultUrl,
  saveState,
  onRetry,
  onSave,
}: ResultViewProps) {
  return (
    <section className={styles.resultCard}>
      <div className={styles.resultHeader}>
        <div>
          <p className={styles.eyebrow}>Ready</p>
          <h2 className={styles.sectionTitle}>{productName} on you</h2>
        </div>
        <p className={styles.resultId}>#{jobId.slice(0, 8)}</p>
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={resultUrl} alt={`Try-on result for ${productName}`} className={styles.resultImage} />

      <div className={styles.resultActions}>
        <button
          type="button"
          onClick={onSave}
          disabled={saveState !== 'idle'}
          className={styles.secondaryButton}
        >
          {saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? 'Saved' : 'Save result'}
        </button>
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
