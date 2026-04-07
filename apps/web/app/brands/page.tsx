import type { Metadata } from "next";
import Image from "next/image";
import { MarketingFooter } from "@/components/landing/marketing-footer";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { FEATURED_BRANDS, brandLogoSrc } from "@/lib/featured-brands";
import styles from "./brands.module.css";

export const metadata: Metadata = {
  title: "Brands",
  description:
    "Browse eyewear partner brands available at TrySpecta—curated frames with virtual try-on where assets are ready.",
};

export default function BrandsPage() {
  return (
    <div className={styles.page}>
      <MarketingHeader brandsPage />
      <main className={styles.main} id="main-content">
        <header className={styles.hero}>
          <div className={styles.heroAccent1} aria-hidden="true" />
          <div className={styles.heroAccent2} aria-hidden="true" />
          <div className={styles.heroInner}>
            <p className={styles.heroEyebrow}>Partners</p>
            <h1 className={styles.heroTitle}>Brands we carry</h1>
            <p className={styles.heroLead}>
              We team up with trusted labels so you get recognizable style and
              consistent quality—then layer virtual try-on on top when a
              frame&apos;s assets meet our bar.
            </p>
          </div>
        </header>

        <section
          className={styles.gridSection}
          aria-labelledby="brand-grid-title"
        >
          <div className={styles.gridIntro}>
            <h2 id="brand-grid-title" className={styles.gridIntroTitle}>
              Shop by brand
            </h2>
            <p className={styles.gridIntroBody}>
              Same partners as on the home page—per-brand shopping will appear
              here when the catalog is wired up.
            </p>
          </div>

          <ul className={styles.grid}>
            {FEATURED_BRANDS.map((brand) => (
              <li key={brand.slug}>
                <article
                  className={styles.card}
                  aria-labelledby={`brand-title-${brand.slug}`}
                >
                  <div className={styles.logoPanel}>
                    <Image
                      src={brandLogoSrc(brand.slug)}
                      alt=""
                      fill
                      className={styles.logoImage}
                      sizes="(max-width: 520px) 100vw, (max-width: 900px) 50vw, 33vw"
                      unoptimized
                    />
                  </div>
                  <div className={styles.cardFooter}>
                    <h3
                      id={`brand-title-${brand.slug}`}
                      className={styles.brandName}
                    >
                      {brand.name}
                    </h3>
                    <p className={styles.brandHint}>Catalog coming soon</p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <MarketingFooter brandsPage />
    </div>
  );
}
