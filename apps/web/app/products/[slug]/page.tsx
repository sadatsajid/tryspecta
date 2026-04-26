import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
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

  const primaryImage = product.images[0] ?? {
    url: product.primaryImageUrl,
    alt: product.primaryImageAlt,
    sortOrder: 0
  };
  const featureSummary = product.properties.slice(0, 3);

  return (
    <>
      <MarketingHeader />
      <main className={styles.page}>
        <Link href="/products" className={styles.backLink}>
          Shop all frames
        </Link>

        <section className={styles.hero} aria-labelledby="product-title">
          <div className={styles.mediaStage}>
            <div className={styles.heroImageWrap}>
              <Image
                src={primaryImage.url}
                alt={primaryImage.alt}
                fill
                priority
                sizes="(max-width: 980px) 100vw, 58vw"
                className={styles.heroImage}
              />
            </div>
            {product.images.length > 1 ? (
              <div className={styles.gallery} aria-label="Product images">
                {product.images.map((image) => (
                  <div
                    key={`${image.url}-${image.sortOrder}`}
                    className={styles.thumbnailWrap}
                  >
                    <Image
                      src={image.url}
                      alt={image.alt}
                      fill
                      sizes="120px"
                      className={styles.thumbnail}
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <article className={styles.details}>
            <p className={styles.category}>{product.category}</p>
            <h1 id="product-title" className={styles.title}>
              {product.name}
            </h1>
            <p className={styles.price}>
              {formatPrice(product.priceCents, product.currency)}
            </p>
            <p className={styles.description}>{product.description}</p>

            <div className={styles.promiseGrid} aria-label="Product benefits">
              <div>
                <span className={styles.promiseValue}>1 photo</span>
                <span className={styles.promiseLabel}>to see the fit</span>
              </div>
              <div>
                <span className={styles.promiseValue}>0 visits</span>
                <span className={styles.promiseLabel}>to the store</span>
              </div>
            </div>

            <div className={styles.actions}>
              <Link href={`/products/${product.slug}/try-on`} className={styles.tryOnLink}>
                Try on this frame
              </Link>
              <ProductActions productId={product.id} />
            </div>

            <p className={styles.actionNote}>
              Built for tight schedules: preview the frame on your face, then
              check out when it feels right.
            </p>
          </article>
        </section>

        <section className={styles.experience} aria-labelledby="experience-heading">
          <div className={styles.experienceHeader}>
            <p className={styles.sectionKicker}>From screen to decision</p>
            <h2 id="experience-heading" className={styles.sectionTitle}>
              The showroom is already in your hand.
            </h2>
          </div>
          <div className={styles.experienceGrid}>
            <div className={styles.experienceItem}>
              <h3>Try it first.</h3>
              <p>Use virtual try-on before you spend time, money, or a trip.</p>
            </div>
            <div className={styles.experienceItem}>
              <h3>Compare calmly.</h3>
              <p>Open a few frames, see them on you, and choose without pressure.</p>
            </div>
            <div className={styles.experienceItem}>
              <h3>Order quickly.</h3>
              <p>Add to cart or buy now when the pair looks like yours.</p>
            </div>
          </div>
        </section>

        <section className={styles.specs} aria-labelledby="specs-heading">
          <div>
            <p className={styles.sectionKicker}>Design details</p>
            <h2 id="specs-heading" className={styles.sectionTitle}>
              Quietly considered.
            </h2>
          </div>

          <div className={styles.specPanel}>
            {featureSummary.length > 0 ? (
              <dl className={styles.properties}>
                {featureSummary.map((property) => (
                  <div
                    key={`${property.key}-${property.value}`}
                    className={styles.propertyRow}
                  >
                    <dt>{property.key}</dt>
                    <dd>{property.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className={styles.emptySpecs}>
                Detailed specifications are being prepared for this frame.
              </p>
            )}
          </div>
        </section>

        {product.images.length > 1 ? (
          <section className={styles.imageStory} aria-label="More product views">
            {product.images.slice(1).map((image) => (
              <div key={`${image.url}-${image.sortOrder}`} className={styles.storyImageWrap}>
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 900px) 100vw, 50vw"
                  className={styles.storyImage}
                />
              </div>
            ))}
          </section>
        ) : null}
      </main>
      <MarketingFooter />
    </>
  );
}
