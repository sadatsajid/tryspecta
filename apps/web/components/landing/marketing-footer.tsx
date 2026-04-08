import { TrySpectaLogo } from "@/components/brand/tryspecta-logo";
import Link from "next/link";
import { MARKETING_NAV_ITEMS } from "./marketing-header";
import styles from "./marketing-footer.module.css";

export type MarketingFooterProps = {
  aboutPage?: boolean;
  brandsPage?: boolean;
  glassCategoriesPage?: boolean;
};

export function MarketingFooter({
  aboutPage = false,
  brandsPage = false,
  glassCategoriesPage = false,
}: MarketingFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <TrySpectaLogo size="footer" onDark />

        <nav className={styles.nav} aria-label="Footer">
          {MARKETING_NAV_ITEMS.map((item) => {
            const isAboutCurrent = aboutPage && item.href === "/about";
            const isBrandsCurrent = brandsPage && item.href === "/brands";
            const isGlassCategoriesCurrent =
              glassCategoriesPage && item.href === "/glass-categories";
            const isCurrent =
              isAboutCurrent || isBrandsCurrent || isGlassCategoriesCurrent;
            const className = isCurrent
              ? `${styles.navLink} ${styles.navLinkCurrent}`
              : styles.navLink;

            return (
              <Link
                key={item.label}
                href={item.href}
                className={className}
                aria-current={isCurrent ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className={styles.meta}>
          © {year} TrySpecta. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
