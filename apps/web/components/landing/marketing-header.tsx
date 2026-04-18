import { AuthSessionCTA } from "@/components/auth/auth-session-cta";
import { TrySpectaLogo } from "@/components/brand/tryspecta-logo";
import { getMeForCurrentRequest } from "@/features/auth/server/me-api";
import { getCartIfPresent } from "@/features/cart/server/cart-api";
import { getServerAuthSession } from "@/lib/auth";
import { CartPopoverButton } from "./cart-popover-button";
import Link from "next/link";
import styles from "./marketing-header.module.css";
import type { CartItem, MeResponse } from "@repo/types";

function SearchIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export const MARKETING_NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products" },
  { label: "Glass categories", href: "/glass-categories" },
  { label: "Brands", href: "/brands" },
  { label: "About us", href: "/about" },
] as const;

type MarketingHeaderAuthCTA = "default" | "signup" | "login";

type MarketingHeaderProps = {
  /**
   * Which account call-to-action reflects the current page.
   * `signup` — Sign Up is current (not a link).
   * `login` — Log In is current; Sign up links to /signup.
   */
  authCTA?: MarketingHeaderAuthCTA;
  /** Highlights the About us nav item as the current page. */
  aboutPage?: boolean;
  /** Highlights the Brands nav item as the current page. */
  brandsPage?: boolean;
  /** Highlights the Glass categories nav item as the current page. */
  glassCategoriesPage?: boolean;
  hideCartButton?: boolean;
  currentUser?: MeResponse | null;
};

export async function MarketingHeader({
  authCTA = "default",
  aboutPage = false,
  brandsPage = false,
  glassCategoriesPage = false,
  hideCartButton = false,
  currentUser,
}: MarketingHeaderProps) {
  const session = await getServerAuthSession();
  const sessionEmail = session?.user?.email ?? null;
  let me = currentUser ?? null;
  let cartCount = 0;
  let cartItems: CartItem[] = [];

  if (me === null && session?.user?.id) {
    try {
      me = await getMeForCurrentRequest();
    } catch (error) {
      console.warn('[marketing-header] failed to load current user profile', error);
    }
  }

  try {
    const cart = await getCartIfPresent();
    cartCount = cart?.cart.totalItems ?? 0;
    cartItems = cart?.cart.items ?? [];
  } catch (error) {
    console.warn('[marketing-header] failed to load cart count', error);
  }

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <TrySpectaLogo priority />

        <nav className={styles.nav} aria-label="Primary">
          {MARKETING_NAV_ITEMS.map((item) => {
            const isAboutCurrent = aboutPage && item.href === "/about";
            const isBrandsCurrent = brandsPage && item.href === "/brands";
            const isGlassCategoriesCurrent =
              glassCategoriesPage && item.href === "/glass-categories";
            const isCurrent =
              isAboutCurrent || isBrandsCurrent || isGlassCategoriesCurrent;
            const navClassName = isCurrent
              ? `${styles.navLink} ${styles.navLinkCurrent}`
              : styles.navLink;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={navClassName}
                aria-current={isCurrent ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Search"
          >
            <SearchIcon />
          </button>
          {hideCartButton ? null : (
            <CartPopoverButton items={cartItems} totalItems={cartCount} />
          )}
          {sessionEmail ? (
            <AuthSessionCTA
              email={me?.email ?? sessionEmail}
              fullName={me?.fullName ?? null}
            />
          ) : (
            <>
              {authCTA === "signup" && (
                <span
                  className={`${styles.signUpButton} ${styles.signUpButtonOnPage}`}
                  aria-current="page"
                >
                  <UserIcon />
                  Sign Up
                </span>
              )}
              {authCTA === "login" && (
                <>
                  <Link href="/signup" className={styles.headerAuthAlt}>
                    Sign up
                  </Link>
                  <span
                    className={`${styles.signUpButton} ${styles.signUpButtonOnPage}`}
                    aria-current="page"
                  >
                    <UserIcon />
                    Log In
                  </span>
                </>
              )}
              {authCTA === "default" && (
                <Link href="/signup" className={styles.signUpButton}>
                  <UserIcon />
                  Sign Up
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
