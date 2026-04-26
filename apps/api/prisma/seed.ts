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

function unsplashImage(photoId: string): string {
  return `https://images.unsplash.com/${photoId}?w=1400&q=85&auto=format&fit=crop`;
}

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
        url: unsplashImage('photo-1766998197662-f277a542cfd0'),
        alt: 'Black cat-eye glasses styled on a neutral studio background',
        sortOrder: 0,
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
        url: unsplashImage('photo-1758552322632-ba288778c770'),
        alt: 'Gold-framed modern eyeglasses in a dark premium studio still life',
        sortOrder: 0,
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
        url: unsplashImage('photo-1761896895290-c2a2b5f4c862'),
        alt: 'Clear and tortoise optical eyeglasses arranged beside a camera',
        sortOrder: 0,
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
        url: unsplashImage('photo-1760446032400-506ec8963e6a'),
        alt: 'Tortoiseshell sunglasses resting on a light stone pedestal',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Acetate', sortOrder: 0 },
      { key: 'Temple Length', value: '145mm', sortOrder: 1 },
      { key: 'Hinge Type', value: 'Spring Hinge', sortOrder: 2 },
    ],
  },
  {
    slug: 'luma-white',
    name: 'Luma White',
    category: ProductCategory.sunglasses,
    description:
      'Oversized white-frame sunglasses with dark lenses and a crisp editorial finish.',
    priceCents: 13900,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1755869947949-51c85d88925b'),
        alt: 'White oversized sunglasses on a colorful reflective surface',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Bio-acetate', sortOrder: 0 },
      { key: 'Lens Type', value: 'Tinted CR-39', sortOrder: 1 },
      { key: 'UV Protection', value: 'UV400', sortOrder: 2 },
    ],
  },
  {
    slug: 'atlas-concrete',
    name: 'Atlas Concrete',
    category: ProductCategory.optical,
    description:
      'Architectural optical frames with a precise bridge and balanced everyday silhouette.',
    priceCents: 11900,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1761864293845-90f7ff41739b'),
        alt: 'Three stylish glasses frames arranged on concrete shapes',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Mixed acetate', sortOrder: 0 },
      { key: 'Lens Width', value: '51mm', sortOrder: 1 },
      { key: 'Bridge Width', value: '19mm', sortOrder: 2 },
    ],
  },
  {
    slug: 'noir-clip',
    name: 'Noir Clip',
    category: ProductCategory.sunglasses,
    description:
      'Black cat-eye optical frame with a clip-on sunglass lens for fast switching.',
    priceCents: 15900,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1766998197662-f277a542cfd0'),
        alt: 'Black cat-eye glasses with a matching clip-on sunglass lens',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Acetate', sortOrder: 0 },
      { key: 'Lens System', value: 'Magnetic clip-on', sortOrder: 1 },
      { key: 'Lens Color', value: 'Smoke', sortOrder: 2 },
    ],
  },
  {
    slug: 'mosaic-black',
    name: 'Mosaic Black',
    category: ProductCategory.optical,
    description:
      'Rectangular black optical frames with patterned temple interiors and a polished studio look.',
    priceCents: 11500,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1766998224439-9f048ed4d687'),
        alt: 'Black rectangular eyeglasses with colorful patterned arms',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Acetate', sortOrder: 0 },
      { key: 'Temple Length', value: '145mm', sortOrder: 1 },
      { key: 'Hinge Type', value: 'Barrel hinge', sortOrder: 2 },
    ],
  },
  {
    slug: 'ember-tortoise',
    name: 'Ember Tortoise',
    category: ProductCategory.sunglasses,
    description:
      'Warm tortoiseshell sunglasses with a confident shape and rich color contrast.',
    priceCents: 13500,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1761845687464-0df22001a80c'),
        alt: 'Tortoiseshell sunglasses photographed on a red studio background',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Acetate', sortOrder: 0 },
      { key: 'Lens Type', value: 'Polarized', sortOrder: 1 },
      { key: 'Lens Color', value: 'Brown', sortOrder: 2 },
    ],
  },
  {
    slug: 'nomad-round',
    name: 'Nomad Round',
    category: ProductCategory.optical,
    description:
      'Round tortoiseshell frames with magnetic sun lenses for travel days and long commutes.',
    priceCents: 14500,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1742866398382-3db5066d72d7'),
        alt: 'Round glasses with magnetic clip-on sunglasses',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Tortoise acetate', sortOrder: 0 },
      { key: 'Lens System', value: '5-in-1 clip-on', sortOrder: 1 },
      { key: 'Bridge Width', value: '20mm', sortOrder: 2 },
    ],
  },
  {
    slug: 'porto-smoke',
    name: 'Porto Smoke',
    category: ProductCategory.sunglasses,
    description:
      'Low-profile sunglasses with smoked lenses and a refined tabletop product finish.',
    priceCents: 12500,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1724927537639-a31846c7b94d'),
        alt: 'Pair of sunglasses sitting on top of a table',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Metal alloy', sortOrder: 0 },
      { key: 'Lens Color', value: 'Smoke gray', sortOrder: 1 },
      { key: 'Weight', value: '26g', sortOrder: 2 },
    ],
  },
  {
    slug: 'slate-switch',
    name: 'Slate Switch',
    category: ProductCategory.optical,
    description:
      'Browline optical frame with multiple magnetic sun clips for work, errands, and weekends.',
    priceCents: 16900,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1743385729254-55aa926f24b4'),
        alt: 'Eyeglasses with several magnetic clip-on sunglasses',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'TR90 blend', sortOrder: 0 },
      { key: 'Lens System', value: 'Multi-clip', sortOrder: 1 },
      { key: 'Included Clips', value: '5', sortOrder: 2 },
    ],
  },
  {
    slug: 'daily-edit',
    name: 'Daily Edit',
    category: ProductCategory.optical,
    description:
      'Minimal eyeglasses styled with daily essentials for a clean, modern routine.',
    priceCents: 9500,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1770801153497-959241fce3ae'),
        alt: 'Eyeglasses arranged with daily essentials in a flat lay',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Light acetate', sortOrder: 0 },
      { key: 'Lens Width', value: '50mm', sortOrder: 1 },
      { key: 'Finish', value: 'Soft gloss', sortOrder: 2 },
    ],
  },
  {
    slug: 'mercer-clear',
    name: 'Mercer Clear',
    category: ProductCategory.optical,
    description:
      'Transparent champagne optical frames with an editorial lifestyle edge.',
    priceCents: 10500,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1761896895290-c2a2b5f4c862'),
        alt: 'Two pairs of eyeglasses and a camera on textured fabric',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Crystal acetate', sortOrder: 0 },
      { key: 'Lens Width', value: '52mm', sortOrder: 1 },
      { key: 'Temple Length', value: '142mm', sortOrder: 2 },
    ],
  },
  {
    slug: 'obsidian-trio',
    name: 'Obsidian Trio',
    category: ProductCategory.sunglasses,
    description:
      'Premium smoked-lens frames with gold hardware and a dark gallery presentation.',
    priceCents: 17900,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1758552322632-ba288778c770'),
        alt: 'Three modern eyeglasses with gold frames on a dark background',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Stainless steel', sortOrder: 0 },
      { key: 'Lens Color', value: 'Smoked amber', sortOrder: 1 },
      { key: 'Finish', value: 'Brushed gold', sortOrder: 2 },
    ],
  },
  {
    slug: 'zephyr-stone',
    name: 'Zephyr Stone',
    category: ProductCategory.sunglasses,
    description:
      'Brown tortoiseshell sunglasses staged on stone for a restrained luxury feel.',
    priceCents: 13200,
    currency: 'USD',
    images: [
      {
        url: unsplashImage('photo-1760446032400-506ec8963e6a'),
        alt: 'Brown tortoiseshell sunglasses displayed on a stone block',
        sortOrder: 0,
      },
    ],
    properties: [
      { key: 'Frame Material', value: 'Tortoise acetate', sortOrder: 0 },
      { key: 'Lens Type', value: 'Polarized', sortOrder: 1 },
      { key: 'UV Protection', value: 'UV400', sortOrder: 2 },
    ],
  },
];

async function main(): Promise<void> {
  await prisma.user.upsert({
    where: { id: DEV_SEED_USER_ID },
    update: {
      fullName: 'Dev User',
      gender: null,
      tryOnCreditsRemaining: 10,
    },
    create: {
      id: DEV_SEED_USER_ID,
      email: 'dev@tryspecta.local',
      fullName: 'Dev User',
      gender: null,
      passwordHash: null,
      emailVerifiedAt: null,
      tryOnCreditsRemaining: 10,
    },
  });

  for (const product of products) {
    const savedProduct = await prisma.product.upsert({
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

    await prisma.productAsset.upsert({
      where: { productId: savedProduct.id },
      update: {
        overlayUrl: product.images[0]?.url ?? 'https://example.com/placeholder-product-image.jpg',
        qaStatus: 'approved',
        notes: 'Seeded MVP placeholder asset. Replace with hand-curated cutout before launch.',
      },
      create: {
        productId: savedProduct.id,
        overlayUrl: product.images[0]?.url ?? 'https://example.com/placeholder-product-image.jpg',
        qaStatus: 'approved',
        notes: 'Seeded MVP placeholder asset. Replace with hand-curated cutout before launch.',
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
