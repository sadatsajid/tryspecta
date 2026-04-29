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

function formatCategory(category: string): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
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
  const secondaryImages = product.images.slice(1, 4);
  const featureSummary = product.properties;
  const signatureDetails = featureSummary.slice(0, 3);
  const frameMaterial = featureSummary.find((property) =>
    property.key.toLowerCase().includes('material')
  );
  const lensDetail = featureSummary.find((property) =>
    property.key.toLowerCase().includes('lens')
  );
  const categoryLabel = formatCategory(product.category);

  return (
    <>
      <MarketingHeader />
      <main className={styles.page}>
        <div className={styles.topBar}>
          <Link href="/products" className={styles.backLink}>
            Shop all frames
          </Link>
          <div className={styles.serviceStrip} aria-label="Shopping services">
            <span>Virtual try-on ready</span>
            <span>Secure checkout</span>
            <span>Fast delivery options</span>
          </div>
        </div>

        <section className={styles.hero} aria-labelledby="product-title">
          <div className={styles.leftColumn}>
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
              {secondaryImages.length > 0 ? (
                <div className={styles.gallery} aria-label="Additional product images">
                  {secondaryImages.map((image, index) => (
                    <div
                      key={`${image.url}-${image.sortOrder}`}
                      className={
                        index === 0 ? styles.galleryImageWide : styles.galleryImageWrap
                      }
                    >
                      <Image
                        src={image.url}
                        alt={image.alt}
                        fill
                        sizes="(max-width: 980px) 50vw, 24vw"
                        className={styles.galleryImage}
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className={styles.infoStack} aria-label="Product information">
              <details className={styles.infoPanel} open>
                <summary>Product details</summary>
                <div className={styles.infoPanelBody}>
                  <p>{product.description}</p>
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
                    <p>Detailed specifications are being prepared for this frame.</p>
                  )}
                </div>
              </details>

              <details className={styles.infoPanel}>
                <summary>Size and fit</summary>
                <div className={styles.infoPanelBody}>
                  <p>
                    Use virtual try-on to check how the frame shape sits with
                    your face before checkout.
                  </p>
                  <div className={styles.fitMetrics}>
                    <span>Frame: {frameMaterial?.value ?? categoryLabel}</span>
                    <span>Lens: {lensDetail?.value ?? categoryLabel}</span>
                  </div>
                </div>
              </details>

              <details className={styles.infoPanel}>
                <summary>Included with your order</summary>
                <div className={styles.infoPanelBody}>
                  <p>
                    Each order includes the selected frame, checkout protection,
                    and access to your try-on result for confident comparison.
                  </p>
                </div>
              </details>

              <details className={styles.infoPanel}>
                <summary>Free shipping and returns</summary>
                <div className={styles.infoPanelBody}>
                  <p>
                    Shipping choices are shown at checkout, with a clean cart
                    flow if you want to keep comparing frames first.
                  </p>
                </div>
              </details>
            </div>
          </div>

          <aside className={styles.details} aria-label="Product purchase panel">
            <div className={styles.detailHeader}>
              <div className={styles.productMeta}>
                <span>{categoryLabel}</span>
                {frameMaterial ? <span>{frameMaterial.value}</span> : null}
              </div>
              <h1 id="product-title" className={styles.title}>
                {product.name}
              </h1>
              <p className={styles.description}>{product.description}</p>
            </div>

            <div className={styles.priceBlock}>
              <p className={styles.price}>
                {formatPrice(product.priceCents, product.currency)}
              </p>
              <p className={styles.priceNote}>
                Shipping and taxes calculated at checkout.
              </p>
            </div>

            <div className={styles.actions}>
              <Link href={`/products/${product.slug}/try-on`} className={styles.tryOnLink}>
                Try on this frame
              </Link>
              <ProductActions productId={product.id} />
            </div>

            {signatureDetails.length > 0 ? (
              <dl className={styles.signatureList} aria-label="Key frame details">
                {signatureDetails.map((property) => (
                  <div
                    key={`${property.key}-${property.value}`}
                    className={styles.signatureItem}
                  >
                    <dt>{property.key}</dt>
                    <dd>{property.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <div className={styles.assurancePanel} aria-label="Purchase assurances">
              <div>
                <span className={styles.assuranceTitle}>Fit confidence</span>
                <span className={styles.assuranceCopy}>
                  Preview the frame on your face before checkout.
                </span>
              </div>
              <div>
                <span className={styles.assuranceTitle}>Easy order flow</span>
                <span className={styles.assuranceCopy}>
                  Buy now or add to cart without leaving the product page.
                </span>
              </div>
            </div>
          </aside>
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
