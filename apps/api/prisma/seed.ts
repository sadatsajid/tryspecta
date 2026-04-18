import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, ProductCategory } from '@prisma/client';
import { Pool } from 'pg';

const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/tryspecta?schema=public';
const pool = new Pool({ connectionString: databaseUrl });
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
});

/** Stable id for local `/api/me` testing via `DEV_INTERNAL_ME_USER_ID` (see `.env.example`). */
const DEV_SEED_USER_ID = '00000000-0000-4000-8000-000000000001';

const products = [
  {
    slug: 'tesla-black',
    name: 'Tesla Black',
    category: ProductCategory.sunglasses,
    description:
      'Bold square-frame sunglasses with polarized lenses and lightweight acetate construction.',
    priceCents: 12900,
    currency: 'USD',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1577803645773-f96470509666?w=1200&q=85&auto=format&fit=crop',
        alt: 'Black square sunglasses on neutral background',
        sortOrder: 0,
      },
      {
        url: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=1200&q=85&auto=format&fit=crop',
        alt: 'Side view of black sunglasses',
        sortOrder: 1,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Acetate', sortOrder: 0 },
      { key: 'Lens Type', value: 'Polarized', sortOrder: 1 },
      { key: 'UV Protection', value: 'UV400', sortOrder: 2 },
    ],
  },
  {
    slug: 'aether-gold',
    name: 'Aether Gold',
    category: ProductCategory.sunglasses,
    description:
      'Refined metal-frame sunglasses with gradient lens tint and adjustable nose pads.',
    priceCents: 14900,
    currency: 'USD',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?w=1200&q=85&auto=format&fit=crop',
        alt: 'Gold aviator sunglasses close-up',
        sortOrder: 0,
      },
      {
        url: 'https://images.unsplash.com/photo-1534452203293-494d7ddbf7e0?w=1200&q=85&auto=format&fit=crop',
        alt: 'Gold sunglasses placed on tabletop',
        sortOrder: 1,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Stainless Steel', sortOrder: 0 },
      { key: 'Lens Color', value: 'Brown Gradient', sortOrder: 1 },
      { key: 'Weight', value: '24g', sortOrder: 2 },
    ],
  },
  {
    slug: 'nova-crystal',
    name: 'Nova Crystal',
    category: ProductCategory.optical,
    description:
      'Everyday optical frames with clear acetate finish and anti-reflective lens option.',
    priceCents: 9900,
    currency: 'USD',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=1200&q=85&auto=format&fit=crop',
        alt: 'Transparent optical eyeglasses',
        sortOrder: 0,
      },
      {
        url: 'https://images.unsplash.com/photo-1591076482161-42ce6da69f67?w=1200&q=85&auto=format&fit=crop',
        alt: 'Crystal optical frame side profile',
        sortOrder: 1,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'TR90', sortOrder: 0 },
      { key: 'Lens Width', value: '52mm', sortOrder: 1 },
      { key: 'Bridge Width', value: '18mm', sortOrder: 2 },
    ],
  },
  {
    slug: 'horizon-tortoise',
    name: 'Horizon Tortoise',
    category: ProductCategory.optical,
    description:
      'Classic tortoise-shell optical frame engineered for comfort and all-day wear.',
    priceCents: 10900,
    currency: 'USD',
    images: [
      {
        url: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&q=85&auto=format&fit=crop',
        alt: 'Tortoise optical glasses front view',
        sortOrder: 0,
      },
      {
        url: 'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?w=1200&q=85&auto=format&fit=crop',
        alt: 'Tortoise optical glasses angled view',
        sortOrder: 1,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Acetate', sortOrder: 0 },
      { key: 'Temple Length', value: '145mm', sortOrder: 1 },
      { key: 'Hinge Type', value: 'Spring Hinge', sortOrder: 2 },
    ],
  },
];

async function main(): Promise<void> {
  await prisma.user.upsert({
    where: { id: DEV_SEED_USER_ID },
    update: {
      fullName: 'Dev User',
      gender: null,
    },
    create: {
      id: DEV_SEED_USER_ID,
      email: 'dev@tryspecta.local',
      fullName: 'Dev User',
      gender: null,
      passwordHash: null,
      emailVerifiedAt: null,
    },
  });

  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        category: product.category,
        description: product.description,
        priceCents: product.priceCents,
        currency: product.currency,
        isActive: true,
        images: {
          deleteMany: {},
          create: product.images,
        },
        properties: {
          deleteMany: {},
          create: product.properties,
        },
      },
      create: {
        slug: product.slug,
        name: product.name,
        category: product.category,
        description: product.description,
        priceCents: product.priceCents,
        currency: product.currency,
        isActive: true,
        images: {
          create: product.images,
        },
        properties: {
          create: product.properties,
        },
      },
    });
  }

  await prisma.promoCode.upsert({
    where: { code: 'WELCOME10' },
    update: {
      type: 'percentage',
      percentageOff: 10,
      amountOffCents: null,
      isActive: true,
    },
    create: {
      code: 'WELCOME10',
      type: 'percentage',
      percentageOff: 10,
      amountOffCents: null,
      isActive: true,
    },
  });

  await prisma.promoCode.upsert({
    where: { code: 'TRYON15' },
    update: {
      type: 'fixed_amount',
      percentageOff: null,
      amountOffCents: 1500,
      isActive: true,
    },
    create: {
      code: 'TRYON15',
      type: 'fixed_amount',
      percentageOff: null,
      amountOffCents: 1500,
      isActive: true,
    },
  });
}

main()
  .catch((error: unknown) => {
    console.error('[seed] failed to seed products', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
