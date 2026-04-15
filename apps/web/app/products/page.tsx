import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { ProductCard } from '@/features/catalog/components/product-card';
import { getProducts } from '@/features/catalog/server/catalog-api';
import styles from './products-page.module.css';

export const metadata: Metadata = {
  title: 'Eyewear Catalog | TrySpecta',
  description:
    'Browse sunglasses and optical glasses from the TrySpecta catalog.',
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
        <section className={styles.header}>
          <p className={styles.kicker}>Catalog</p>
          <h1 className={styles.title}>Sunglasses and Optical Glasses</h1>
          <p className={styles.lead}>
            Production catalog backed by the API. Explore the collection, open a
            product detail page, and add items to your guest cart.
          </p>
        </section>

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

        {products === null ? (
          <p className={styles.empty}>
            The catalog is still warming up. If you just started `pnpm dev:up`,
            give the API a second and refresh.
          </p>
        ) : products.items.length === 0 ? (
          <p className={styles.empty}>No products found in this category yet.</p>
        ) : (
          <section className={styles.grid}>
            {products.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </section>
        )}
      </main>
      <MarketingFooter />
    </>
  );
}
