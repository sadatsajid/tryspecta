import Image from "next/image";
import Link from "next/link";
import { MarketingFooter } from "@/components/landing/marketing-footer";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { FEATURED_BRANDS, brandLogoSrc } from "@/lib/featured-brands";
import styles from "./tryspecta-hero.module.css";
const CATEGORY_TABS = [
  "Eye glasses",
  "Sunglasses",
  "Designer glassses",
] as const;

function ArrowUpRightIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17L17 7" />
      <path d="M7 7h10v10" />
    </svg>
  );
}

const LENS_GLOW_CLASS = {
  blue: styles.lensCardGlowBlue,
  peach: styles.lensCardGlowPeach,
  gold: styles.lensCardGlowGold,
} as const;

const LENS_TYPE_CARDS = [
  {
    label: "PROGRESSIVE'S",
    src: "/images/model-1.jpg",
    alt: "Person wearing round wire-frame glasses",
    objectPosition: "48% 22%",
    glow: "blue" as const,
  },
  {
    label: "BLUE LIGHT FILTER",
    src: "/images/model-2.jpg",
    alt: "Person wearing dark-rimmed glasses",
    objectPosition: "50% 28%",
    glow: "peach" as const,
  },
  {
    label: "DESIGNR GLASSES",
    src: "/images/model-3.jpg",
    alt: "Person wearing round sunglasses-style frames",
    objectPosition: "52% 20%",
    glow: "gold" as const,
  },
];

/** Unsplash — community-style portraits (see unsplash.com/license). */
const FAN_FAVORITES = [
  {
    src: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=600&q=85&auto=format&fit=crop",
    alt: "Person wearing eyeglasses, professional portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=85&auto=format&fit=crop",
    alt: "Person wearing glasses, smiling",
  },
  {
    src: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=600&q=85&auto=format&fit=crop",
    alt: "Person with eyewear, natural light portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&q=85&auto=format&fit=crop",
    alt: "Person wearing stylish frames",
  },
  {
    src: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600&q=85&auto=format&fit=crop",
    alt: "Person wearing glasses, outdoor portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=600&q=85&auto=format&fit=crop",
    alt: "Person smiling, headshot portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&q=85&auto=format&fit=crop",
    alt: "Woman with hoop earrings, portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&q=85&auto=format&fit=crop",
    alt: "Person leaning on wall, casual portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=600&q=85&auto=format&fit=crop",
    alt: "Person in beanie, outdoor portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=85&auto=format&fit=crop",
    alt: "Woman smiling, bright portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?w=600&q=85&auto=format&fit=crop",
    alt: "Person with curly hair, portrait",
  },
  {
    src: "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=600&q=85&auto=format&fit=crop",
    alt: "Person wearing glasses, relaxed portrait",
  },
] as const;

export function TrySpectaHero() {
  return (
    <div className={styles.page}>
      <MarketingHeader />

      <main className={styles.main}>
        <section className={styles.hero} aria-label="Hero">
          <div className={styles.heroContent}>
            <h1 className={styles.heroHeadline}>
              See the World in
              <br />
              Style &amp; Clarity
            </h1>
            <p className={styles.heroDescription}>
              Upgrade your vision with stylish, high-quality eyeglasses designed
              for both comfort and clarity. Whether you need prescription
              glasses, blue-light blocking lenses, or fashion-forward frames, we
              have a curated collection just for you.
            </p>
            <a href="#" className={styles.shopButton}>
              Shop now <span aria-hidden="true">→</span>
            </a>
          </div>

          <div className={styles.heroImageWrap} style={{ position: "relative" }} aria-hidden="true">
            <Image
              src="/images/hero-model.jpg"
              alt=""
              fill
              priority
              className={styles.heroImage}
              sizes="(max-width: 900px) 100vw, 45vw"
            />
          </div>
        </section>

        <section
          className={styles.lensTypeSection}
          aria-labelledby="lens-type-heading"
        >
          <div className={styles.lensTypeInner}>
            <h2 id="lens-type-heading" className={styles.lensTypeTitle}>
              Shop Frames by Lens Type
            </h2>
            <p className={styles.lensTypeLead}>
              We Collaborating with the Best in Eyewear
            </p>
            <p className={styles.lensTypeSub}>
              We partner with industry-leading eyewear brands and lens
              manufacturers to bring you the finest selection of glasses.
            </p>

            <div className={styles.lensCardGrid}>
              {LENS_TYPE_CARDS.map((card) => (
                <a
                  key={card.label}
                  href="#"
                  className={`${styles.lensCard} ${LENS_GLOW_CLASS[card.glow]}`}
                  aria-label={`Shop frames — ${card.label}`}
                >
                  <div
                    className={styles.lensCardImageWrap}
                    style={{ position: "relative" }}
                  >
                    <Image
                      src={card.src}
                      alt={card.alt}
                      fill
                      className={styles.lensCardImage}
                      sizes="(max-width: 900px) 100vw, 33vw"
                      style={{ objectPosition: card.objectPosition }}
                    />
                  </div>
                  <div className={styles.lensCardFooter}>
                    <span className={styles.lensCardLabel}>{card.label}</span>
                    <span className={styles.lensCardAction} aria-hidden="true">
                      <ArrowUpRightIcon />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section
          className={styles.brands}
          aria-labelledby="brands-heading"
        >
          <div className={styles.brandsInner}>
            <div className={styles.brandsHeader}>
              <h2 id="brands-heading" className={styles.brandsTitle}>
                Brands we carry
              </h2>
              <p className={styles.brandsSub}>
                Frames and styles from names you recognize—curated for quality
                and fit, with try-on where assets are ready.
              </p>
            </div>
            <ul className={styles.brandsGrid}>
              {FEATURED_BRANDS.map((brand) => (
                <li key={brand.slug} className={styles.brandCard}>
                  <div className={styles.brandLogoWrap}>
                    <Image
                      src={brandLogoSrc(brand.slug)}
                      alt=""
                      fill
                      className={styles.brandLogo}
                      sizes="120px"
                      unoptimized
                    />
                  </div>
                  <span className={styles.brandName}>{brand.name}</span>
                </li>
              ))}
            </ul>
            <p className={styles.brandsPageLinkWrap}>
              <Link href="/brands" className={styles.brandsPageLink}>
                View all brands <span aria-hidden="true">→</span>
              </Link>
            </p>
          </div>
        </section>

        <section
          className={styles.favorites}
          id="fan-favorites"
          aria-labelledby="favorites-heading"
        >
          <div className={styles.favoritesHeader}>
            <h2 id="favorites-heading" className={styles.favoritesTitle}>
              Our Fan&apos;s favorites
            </h2>
            <p className={styles.favoritesSub}>
              These frames are tried, tested, and loved by our community—many of
              the same styles you&apos;ll browse in the catalog, with try-on
              enabled only where assets meet our quality bar. Whether you need an
              everyday staple or a standout statement piece, these picks never go
              out of style.
            </p>
          </div>
          <div className={styles.favoritesRow}>
            {FAN_FAVORITES.map((item, index) => (
              <div
                key={`${item.src}-${index}`}
                className={styles.favoriteCard}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 900px) 42vw, 180px"
                  className={styles.favoriteImg}
                />
              </div>
            ))}
          </div>
          <div className={styles.dots} aria-hidden="true">
            <span className={`${styles.dot} ${styles.dotActive}`} />
            <span className={styles.dot} />
            <span className={styles.dot} />
          </div>
        </section>

        <section className={styles.categories} aria-label="Browse glasses by category">
          <h2 className={styles.categoriesHeadline}>
            Pick your Glasses that fit&apos;s you
          </h2>
          <div className={styles.categoryTabs} role="tablist">
            {CATEGORY_TABS.map((tab, i) => (
              <button
                key={tab}
                role="tab"
                aria-selected={i === 0}
                className={`${styles.categoryTab} ${i === 0 ? styles.categoryTabActive : ""}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
