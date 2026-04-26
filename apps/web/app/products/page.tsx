import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { ProductCard } from '@/features/catalog/components/product-card';
import { getProducts } from '@/features/catalog/server/catalog-api';
import styles from './products-page.module.css';

export const metadata: Metadata = {
  title: 'Shop Frames | TrySpecta',
  description:
    'Shop sunglasses and optical glasses with virtual try-on from TrySpecta.',
  alternates: {
    canonical: '/products'
  }
};

type ProductCategory = 'sunglasses' | 'optical';

interface ProductsPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function normalizeCategory(value: string | undefined): ProductCategory | undefined {
  if (value === 'sunglasses' || value === 'optical') {
    return value;
  }
  return undefined;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const categoryParam = Array.isArray(resolvedParams.category)
    ? resolvedParams.category[0]
    : resolvedParams.category;
  const category = normalizeCategory(categoryParam);
  let products: Awaited<ReturnType<typeof getProducts>> | null = null;

  try {
    products = await getProducts({ category, limit: 24, offset: 0 });
  } catch (error) {
    console.error('[products/page] failed to load catalog', error);
  }

  return (
    <>
      <MarketingHeader />
      <main className={styles.page}>
        <section className={styles.hero} aria-labelledby="products-heading">
          <p className={styles.kicker}>TrySpecta Collection</p>
          <h1 id="products-heading" className={styles.title}>
            Frames that meet you where your day is.
          </h1>
          <p className={styles.lead}>
            Browse a focused edit of sunglasses and optical frames, try them on
            from home, and move from maybe to ordered in minutes.
          </p>
          <div className={styles.heroMeta} aria-label="Shopping benefits">
            <span>Virtual try-on</span>
            <span>No store visit</span>
            <span>Fast checkout</span>
          </div>
        </section>

        <section className={styles.catalog} aria-label="Product catalog">
          <div className={styles.catalogHeader}>
            <div>
              <p className={styles.catalogEyebrow}>Shop</p>
              <h2 className={styles.catalogTitle}>Choose your frame.</h2>
            </div>
            <nav aria-label="Product categories" className={styles.filters}>
              <Link
                href="/products"
                className={!category ? styles.filterActive : styles.filter}
              >
                All
              </Link>
              <Link
                href="/products?category=sunglasses"
                className={category === 'sunglasses' ? styles.filterActive : styles.filter}
              >
                Sunglasses
              </Link>
              <Link
                href="/products?category=optical"
                className={category === 'optical' ? styles.filterActive : styles.filter}
              >
                Optical
              </Link>
            </nav>
          </div>

          {products === null ? (
            <p className={styles.empty}>
              The catalog is still warming up. If you just started `pnpm dev:up`,
              give the API a second and refresh.
            </p>
          ) : products.items.length === 0 ? (
            <p className={styles.empty}>No products found in this category yet.</p>
          ) : (
            <div className={styles.grid}>
              {products.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
