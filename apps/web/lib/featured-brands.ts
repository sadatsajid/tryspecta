/**
 * Brand marks for marketing (SVGs in /public/images/brands).
 * Logos sourced from Simple Icons (MIT).
 */
export type FeaturedBrand = {
  slug: string;
  name: string;
};

export const FEATURED_BRANDS: readonly FeaturedBrand[] = [
  { slug: "nike", name: "Nike" },
  { slug: "adidas", name: "Adidas" },
  { slug: "puma", name: "Puma" },
  { slug: "dior", name: "Dior" },
  { slug: "hermes", name: "Hermès" },
  { slug: "zara", name: "Zara" },
  { slug: "uniqlo", name: "Uniqlo" },
  { slug: "newbalance", name: "New Balance" },
  { slug: "reebok", name: "Reebok" },
  { slug: "underarmour", name: "Under Armour" },
  { slug: "fila", name: "Fila" },
  { slug: "thenorthface", name: "The North Face" },
];

export function brandLogoSrc(slug: string): string {
  return `/images/brands/${slug}.svg`;
}
