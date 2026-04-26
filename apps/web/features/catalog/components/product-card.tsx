import type { ProductListItem } from '@repo/types';
import Image from 'next/image';
import Link from 'next/link';
import styles from './product-card.module.css';

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(priceCents / 100);
}

interface ProductCardProps {
  product: ProductListItem;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className={styles.card}>
      <Link href={`/products/${product.slug}`} className={styles.imageWrap}>
        <Image
          src={product.primaryImageUrl}
          alt={product.primaryImageAlt}
          fill
          sizes="(max-width: 900px) 100vw, 25vw"
          className={styles.image}
        />
      </Link>
      <div className={styles.content}>
        <div className={styles.headlineRow}>
          <h3 className={styles.title}>
            <Link href={`/products/${product.slug}`}>{product.name}</Link>
          </h3>
          <p className={styles.price}>{formatPrice(product.priceCents, product.currency)}</p>
        </div>
        <p className={styles.description}>{product.description}</p>
        <div className={styles.footer}>
          <p className={styles.category}>{product.category.toUpperCase()}</p>
          <Link href={`/products/${product.slug}`} className={styles.detailsLink}>
            View details
          </Link>
        </div>
      </div>
    </article>
  );
}
