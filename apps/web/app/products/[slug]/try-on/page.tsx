import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { getCurrentSessionUserId } from '@/features/auth/server/session';
import { getProductBySlug } from '@/features/catalog/server/catalog-api';
import { listTryOnSourceImagesForCurrentRequest } from '@/features/try-on/server/try-on-api';
import { TRY_ON_CONSENT_VERSION } from '@repo/types';
import { TryOnFlow } from '@/features/try-on/try-on-flow';
import { ApiConnectionError } from '@/lib/server/api-client';
import styles from './try-on-page.module.css';

interface ProductTryOnPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ jobId?: string }>;
}

function formatPrice(priceCents: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(priceCents / 100);
}

export async function generateMetadata({
  params,
}: ProductTryOnPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { product } = await getProductBySlug(slug);

    return {
      title: `Try On ${product.name} | TrySpecta`,
      description: `Generate a virtual try-on for ${product.name}.`,
    };
  } catch {
    return {
      title: 'Virtual Try-On | TrySpecta',
      description: `Generate a virtual try-on for ${slug}.`,
    };
  }
}

export default async function ProductTryOnPage({
  params,
  searchParams,
}: ProductTryOnPageProps) {
  const userId = await getCurrentSessionUserId();
  if (!userId) {
    redirect('/login');
  }

  const [{ slug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  try {
    const [{ product }, sourceImages] = await Promise.all([
      getProductBySlug(slug),
      listTryOnSourceImagesForCurrentRequest(),
    ]);

    return (
      <>
        <MarketingHeader />
        <main className={styles.page}>
          <TryOnFlow
            consentVersion={TRY_ON_CONSENT_VERSION}
            initialJobId={resolvedSearchParams?.jobId ?? null}
            initialSourceImages={sourceImages.items}
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              description: product.description,
              category: product.category,
              priceLabel: formatPrice(product.priceCents, product.currency),
              primaryImageUrl: product.primaryImageUrl,
            }}
          />
        </main>
        <MarketingFooter />
      </>
    );
  } catch (error) {
    console.error('[products/[slug]/try-on] failed to load product', error);

    const message =
      error instanceof ApiConnectionError
        ? error.message
        : 'We could not load this frame right now. Refresh in a moment.';

    return (
      <>
        <MarketingHeader />
        <main className={styles.page}>
          <section className={styles.page}>
            <p>{message}</p>
            <Link href="/products">Back to products</Link>
          </section>
        </main>
        <MarketingFooter />
      </>
    );
  }
}
