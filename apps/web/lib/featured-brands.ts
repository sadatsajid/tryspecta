/**
 * Brand marks for marketing (SVGs in /public/images/brands).
 * Existing icons use Simple Icons where available; custom wordmark SVGs fill gaps.
 */
type FeaturedBrand = {
  slug: string;
  name: string;
};

export const FEATURED_BRANDS: readonly FeaturedBrand[] = [
  { slug: "rayban", name: "Ray-Ban" },
  { slug: "oakley", name: "Oakley" },
  { slug: "versace", name: "Versace" },
  { slug: "burberry", name: "Burberry" },
  { slug: "dolcegabbana", name: "Dolce&Gabbana" },
  { slug: "celine", name: "Celine" },
  { slug: "gucci", name: "Gucci" },
  { slug: "prada", name: "Prada" },
  { slug: "miumiu", name: "Miu Miu" },
  { slug: "tomford", name: "Tom Ford" },
  { slug: "vogueeyewear", name: "Vogue Eyewear" },
  { slug: "persol", name: "Persol" },
  { slug: "alaia", name: "Alaïa" },
  { slug: "pradalinearossa", name: "Prada Linea Rossa" },
  { slug: "poloralphlauren", name: "Polo Ralph Lauren" },
  { slug: "saintlaurent", name: "Saint Laurent" },
  { slug: "tiffanyandco", name: "Tiffany & Co." },
  { slug: "scuderiaferrari", name: "Scuderia Ferrari" },
  { slug: "jimmychoo", name: "Jimmy Choo" },
  { slug: "diesel", name: "Diesel" },
  { slug: "alainmikli", name: "Alain Mikli" },
  { slug: "mauijim", name: "Maui Jim" },
  { slug: "coach", name: "Coach" },
  { slug: "ralph", name: "Ralph" },
  { slug: "giorgioarmani", name: "Giorgio Armani" },
  { slug: "swarovski", name: "Swarovski" },
  { slug: "armaniexchange", name: "Armani Exchange" },
  { slug: "brunellocucinelli", name: "Brunello Cucinelli" },
  { slug: "loewe", name: "Loewe" },
  { slug: "dior", name: "Dior" },
  { slug: "arnette", name: "Arnette" },
  { slug: "moncler", name: "Moncler" },
  { slug: "bottegaveneta", name: "Bottega Veneta" },
  { slug: "michaelkors", name: "Michael Kors" },
  { slug: "ferrari", name: "Ferrari" },
  { slug: "balenciaga", name: "Balenciaga" },
  { slug: "fendi", name: "Fendi" },
  { slug: "cartier", name: "Cartier" },
  { slug: "chloe", name: "Chloé" },
  { slug: "costadelmar", name: "Costa Del Mar" },
  { slug: "emporioarmani", name: "Emporio Armani" },
  { slug: "oliverpeoples", name: "Oliver Peoples" },
  { slug: "sunglasshutcollection", name: "Sunglass Hut Collection" },
  { slug: "chanel", name: "Chanel" },
  { slug: "nike", name: "Nike" },
  { slug: "adidas", name: "Adidas" },
  { slug: "puma", name: "Puma" },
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
