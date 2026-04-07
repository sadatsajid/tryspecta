import type { Metadata } from "next";
import { MarketingFooter } from "@/components/landing/marketing-footer";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { GLASS_CATEGORIES } from "@/lib/glass-categories";
import styles from "./glass-categories.module.css";

export const metadata: Metadata = {
  title: "Glass categories",
  description:
    "Browse eyewear by category—eye glasses, sunglasses, and designer frames—with virtual try-on where assets are ready.",
};

function categoryInitial(title: string): string {
  return title.trim().charAt(0).toUpperCase();
}

export default function GlassCategoriesPage() {
  return (
    <div className={styles.page}>
      <MarketingHeader glassCategoriesPage />
      <main className={styles.main} id="main-content">
        <header className={styles.hero}>
          <div className={styles.heroAccent1} aria-hidden="true" />
          <div className={styles.heroAccent2} aria-hidden="true" />
          <div className={styles.heroInner}>
            <p className={styles.heroEyebrow}>Browse</p>
            <h1 className={styles.heroTitle}>Glass categories</h1>
            <p className={styles.heroLead}>
              Shop by the way you wear eyewear—from everyday prescription frames
              to sun styles and designer picks. Filters and full catalog browsing
              will land here as we wire up inventory.
            </p>
          </div>
        </header>

        <section
          className={styles.gridSection}
          aria-labelledby="category-grid-title"
        >
          <div className={styles.gridIntro}>
            <h2 id="category-grid-title" className={styles.gridIntroTitle}>
              Shop by category
            </h2>
            <p className={styles.gridIntroBody}>
              Same groupings as on the home page—deep links and faceted search
              will follow when the storefront connects to the catalog API.
            </p>
          </div>

          <ul className={styles.grid}>
            {GLASS_CATEGORIES.map((cat) => (
              <li key={cat.slug}>
                <article
                  className={styles.card}
                  aria-labelledby={`category-title-${cat.slug}`}
                >
                  <div className={styles.visual} aria-hidden="true">
                    <span className={styles.visualLabel}>
                      {categoryInitial(cat.title)}
                    </span>
                  </div>
                  <div className={styles.cardFooter}>
                    <h3
                      id={`category-title-${cat.slug}`}
                      className={styles.categoryTitle}
                    >
                      {cat.title}
                    </h3>
                    <p className={styles.categoryHint}>{cat.blurb}</p>
                    <p className={styles.categoryMeta}>Catalog coming soon</p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <MarketingFooter glassCategoriesPage />
    </div>
  );
}
