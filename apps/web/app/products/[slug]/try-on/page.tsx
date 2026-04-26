import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MarketingFooter } from '@/components/landing/marketing-footer';
import { MarketingHeader } from '@/components/landing/marketing-header';
import { getCurrentSessionUserId } from '@/features/auth/server/session';
import { getProductBySlug } from '@/features/catalog/server/catalog-api';
import { TryOnFlow } from '@/features/try-on/try-on-flow';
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
  const { product } = await getProductBySlug(slug);

  return {
    title: `Try On ${product.name} | TrySpecta`,
    description: `Generate a virtual try-on for ${product.name}.`,
  };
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
  const { product } = await getProductBySlug(slug);

  return (
    <>
      <MarketingHeader />
      <main className={styles.page}>
        <TryOnFlow
          initialJobId={resolvedSearchParams?.jobId ?? null}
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
}
