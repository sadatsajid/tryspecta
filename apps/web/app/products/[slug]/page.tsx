import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { ProductActions } from '@/features/cart/components/product-actions';
import { getProductBySlug } from '@/features/catalog/server/catalog-api';
import styles from './product-detail-page.module.css';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(priceCents / 100);
}

export async function generateMetadata({
  params
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { product } = await getProductBySlug(slug);
    return {
      title: `${product.name} | TrySpecta`,
      description: product.description,
      alternates: {
        canonical: `/products/${product.slug}`
      },
      openGraph: {
        title: product.name,
        description: product.description,
        images: [product.primaryImageUrl]
      }
    };
  } catch {
    return {
      title: 'Product Not Found | TrySpecta',
      alternates: {
        canonical: `/products/${slug}`
      }
    };
  }
}

export default async function ProductDetailPage({
  params
}: ProductDetailPageProps) {
  const { slug } = await params;

  let product: Awaited<ReturnType<typeof getProductBySlug>>['product'];
  try {
    const response = await getProductBySlug(slug);
    product = response.product;
  } catch {
    notFound();
  }

  return (
    <>
      <MarketingHeader />
      <main className={styles.page}>
        <section className={styles.grid}>
          <div className={styles.gallery}>
            {product.images.map((image) => (
              <div key={`${image.url}-${image.sortOrder}`} className={styles.imageWrap}>
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 1000px) 100vw, 50vw"
                  className={styles.image}
                />
              </div>
            ))}
          </div>

          <article className={styles.details}>
            <p className={styles.category}>{product.category.toUpperCase()}</p>
            <h1 className={styles.title}>{product.name}</h1>
            <p className={styles.price}>
              {formatPrice(product.priceCents, product.currency)}
            </p>
            <p className={styles.description}>{product.description}</p>

            <ProductActions productId={product.id} />

            <section>
              <h2 className={styles.propertiesTitle}>Properties</h2>
              <dl className={styles.properties}>
                {product.properties.map((property) => (
                  <div key={`${property.key}-${property.value}`} className={styles.propertyRow}>
                    <dt>{property.key}</dt>
                    <dd>{property.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </article>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
