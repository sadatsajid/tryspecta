import type { Metadata } from "next";
import Image from "next/image";
import { MarketingFooter } from "@/components/landing/marketing-footer";
import { MarketingHeader } from "@/components/landing/marketing-header";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Virtual try-on for glasses: browse frames, upload a selfie with consent, and shop with private, validated previews.",
};

/** Unsplash sources — eyewear & lifestyle (see unsplash.com/license). */
const HERO_COLLAGE = [
  {
    src: "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=900&q=85&auto=format&fit=crop",
    alt: "Tortoiseshell eyeglasses on a light surface",
    className: styles.collageImg1,
  },
  {
    src: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=900&q=85&auto=format&fit=crop",
    alt: "Sunglasses with green lenses",
    className: styles.collageImg2,
  },
  {
    src: "https://images.unsplash.com/photo-1685736091514-2d208e741aa8?w=700&q=85&auto=format&fit=crop",
    alt: "A person holding up a pair of red sunglasses",
    className: styles.collageImg3,
  },
] as const;

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <MarketingHeader aboutPage />
      <main className={styles.main} id="main-content">
        <section className={styles.hero} aria-labelledby="about-hero-title">
          <div className={styles.heroVisual}>
            <div className={styles.collageInner}>
              {HERO_COLLAGE.map((item, i) => (
                <div
                  key={item.src}
                  className={`${styles.collageImg} ${item.className}`}
                >
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    priority={i === 0}
                    sizes="(max-width: 900px) 45vw, 28vw"
                    className={styles.coverImg}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className={styles.heroCopy}>
            <h1 id="about-hero-title" className={styles.heroTitle}>
              About Us
            </h1>
            <p className={styles.heroBody}>
              Upgrade your vision with stylish, high-quality eyeglasses—and see
              them on your face before you commit. TrySpecta is a{" "}
              <strong>glasses-first</strong> store built around virtual try-on:
              upload a selfie, get a believable preview when a frame supports it,
              then move to cart when you&apos;re ready—without guessing from
              product shots alone.
            </p>
          </div>
        </section>

        <div className={styles.proseStack}>
          <section
            className={styles.proseBlock}
            id="our-story"
            aria-labelledby="our-story-heading"
          >
            <h2 id="our-story-heading" className={styles.proseTitle}>
              Why TrySpecta exists
            </h2>
            <div className={styles.proseBody}>
              <p>
                Static catalog photos rarely answer what online shoppers actually
                ask: <em>how will this look on me?</em> Our goal is to reduce that
                hesitation with a believable virtual try-on path—so you can
                compare frames, preview results, and convert when it feels right.
              </p>
              <p>
                Phase 1 is intentionally focused: <strong>glasses only</strong>,
                with catalog and product pages, variant selection, and try-on where
                assets are ready—plus cart and checkout when you&apos;re sold on a
                pair.
              </p>
            </div>
          </section>

          <section
            className={styles.proseBlock}
            id="how-try-on-works"
            aria-labelledby="how-try-on-heading"
          >
            <h2 id="how-try-on-heading" className={styles.proseTitle}>
              How virtual try-on works
            </h2>
            <div className={styles.proseBody}>
              <p>
                Try-on runs as an <strong>asynchronous</strong> job—so the site
                stays responsive while your preview is prepared. You&apos;ll see
                clear states from consent and upload through validation,
                generation, and done—or a plain-spoken message if something
                doesn&apos;t pass.
              </p>
            </div>
            <ol className={styles.proseList}>
              <li>
                <strong>Consent</strong> — you agree how your photo is used before
                anything is sent.
              </li>
              <li>
                <strong>Upload &amp; checks</strong> — the browser does fast
                pre-validation; the server enforces size, format, moderation, and
                sensible face checks so bad inputs don&apos;t waste your time.
              </li>
              <li>
                <strong>Queue &amp; generate</strong> — eligible frames use
                render-ready assets; try-on only turns on when quality is
                approved.
              </li>
              <li>
                <strong>Result &amp; next steps</strong> — view your preview, add
                to cart, and check out—returning shoppers can compare past try-ons
                when signed in.
              </li>
            </ol>
          </section>

          <section
            className={styles.proseBlock}
            id="privacy-trust"
            aria-labelledby="privacy-heading"
          >
            <h2 id="privacy-heading" className={styles.proseTitle}>
              Privacy and trust
            </h2>
            <div className={styles.proseBody}>
              <p>
                Your images are treated as <strong>private</strong>—not public
                hotlinks. Access to try-on output is designed around short-lived,
                controlled links, with retention and cleanup as part of the
                product—not an afterthought.
              </p>
              <p>
                Guests can explore try-on where available; creating an account
                helps attach history when you&apos;re ready—without losing the
                frictionless first visit.
              </p>
            </div>
          </section>

          <section
            className={styles.proseBlock}
            id="whats-in-scope"
            aria-labelledby="scope-heading"
          >
            <h2 id="scope-heading" className={styles.proseTitle}>
              What we&apos;re focused on first
            </h2>
            <div className={styles.proseBody}>
              <p>
                We&apos;re investing in photo-based try-on in the browser—not live
                AR or webcam gimmicks—so quality and reliability come first. That
                focus lets us tune validation, provider handoff, and the path
                from preview to purchase end to end.
              </p>
            </div>
          </section>
        </div>
      </main>

      <MarketingFooter aboutPage />
    </div>
  );
}
