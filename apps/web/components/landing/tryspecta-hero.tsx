import Image from "next/image";
import Link from "next/link";
import { MarketingFooter } from "@/components/landing/marketing-footer";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { FEATURED_BRANDS, brandLogoSrc } from "@/lib/featured-brands";
import styles from "./tryspecta-hero.module.css";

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
    label: "DESIGNER GLASSES",
    src: "/images/model-3.jpg",
    alt: "Person wearing round sunglasses-style frames",
    objectPosition: "52% 20%",
    glow: "gold" as const,
  },
] as const;

const HOW_IT_WORKS = [
  {
    title: "One Photo.",
    body: "Take a selfie. No scans, no measurements, no app downloads. That's the entire setup.",
  },
  {
    title: "Any Frame.",
    body: "Browse our catalog — or snap any pair you spot in the wild. The world is your showroom.",
  },
  {
    title: "In Seconds.",
    body: "AI handles the work. You see yourself wearing them faster than the kettle boils.",
  },
] as const;

const TESTIMONIALS = [
  {
    quote:
      "I tried on twelve frames before bed. Bought two. They look exactly like the preview.",
    author: "Maya, designer",
  },
  {
    quote: "I haven't walked into an optical store in six months. Why would I?",
    author: "David, software engineer",
  },
  {
    quote:
      "I sent four options to my sister. She picked one. I ordered it on the train. That used to be a whole weekend.",
    author: "Priya, student",
  },
] as const;

export function TrySpectaHero() {
  return (
    <div className={styles.page}>
      <MarketingHeader />

      <main className={styles.main}>
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className={styles.hero} aria-label="Hero">
          <div className={styles.heroContent}>
            <h1 className={styles.heroHeadline}>
              See yourself in them.
              <br />
              <span className={styles.heroHeadlineAccent}>
                Before you ever wear them.
              </span>
            </h1>
            <p className={styles.heroDescription}>
              Upload a photo. Pick a frame. Watch yourself try on glasses from
              anywhere — in seconds. No store. No appointment. No guessing.
            </p>
            <Link href="/products" className={styles.shopButton}>
              Try on a frame <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div
            className={styles.heroImageWrap}
            style={{ position: "relative" }}
            aria-hidden="true"
          >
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

        {/* ── How It Works Strip ────────────────────────────────── */}
        <section className={styles.featureStrip} aria-label="How it works">
          <div className={styles.featureStripInner}>
            {HOW_IT_WORKS.map((f) => (
              <div key={f.title} className={styles.featureItem}>
                <h3 className={styles.featureTitle}>{f.title}</h3>
                <p className={styles.featureSub}>{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Shop by Lens Type ─────────────────────────────────── */}
        <section
          className={styles.lensTypeSection}
          aria-labelledby="lens-type-heading"
        >
          <div className={styles.lensTypeInner}>
            <h2 id="lens-type-heading" className={styles.lensTypeTitle}>
              Built for the way you actually shop.
            </h2>
            <p className={styles.lensTypeLead}>Your face. Every frame type.</p>
            <p className={styles.lensTypeSub}>
              Try on before you buy — available across every lens category in
              our catalog. Progressives, blue-light, designer — see them all on
              you first.
            </p>

            <div className={styles.lensCardGrid}>
              {LENS_TYPE_CARDS.map((card) => (
                <Link
                  key={card.label}
                  href="/products"
                  className={`${styles.lensCard} ${LENS_GLOW_CLASS[card.glow]}`}
                  aria-label={`Shop frames — ${card.label}`}
                >
                  <div className={styles.lensCardImageWrap}>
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
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── Brands ───────────────────────────────────────────── */}
        <section className={styles.brands} aria-labelledby="brands-heading">
          <div className={styles.brandsInner}>
            <div className={styles.brandsHeader}>
              <h2 id="brands-heading" className={styles.brandsTitle}>
                Brands we carry
              </h2>
              <p className={styles.brandsSub}>
                Frames and styles from names you recognize — curated for quality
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

        {/* ── Emotional ─────────────────────────────────────────── */}
        <section
          className={styles.emotional}
          aria-labelledby="emotional-heading"
        >
          <div className={styles.emotionalInner}>
            <p className={styles.emotionalEyebrow}>
              The mirror just got smarter.
            </p>
            <h2 id="emotional-heading" className={styles.emotionalHeadline}>
              Glasses aren&apos;t an accessory.
              <br />
              They&apos;re the first thing the world sees.
            </h2>
            <p className={styles.emotionalBody}>
              They sit where you smile. Where you speak. Where you make eye
              contact in interviews, on first dates, in the photos you&apos;ll
              keep for years. The right pair doesn&apos;t just fit your face —
              it tells the world who you are, before you say a word.
            </p>
            <p className={styles.emotionalBody}>
              TrySpecta gives you certainty. Not someone else&apos;s opinion.
              Not a salesperson&apos;s nod.{" "}
              <em>You — looking at you — wearing the frame.</em>
            </p>
          </div>
        </section>

        {/* ── Testimonials ─────────────────────────────────────── */}
        <section
          className={styles.testimonials}
          aria-labelledby="testimonials-heading"
        >
          <div className={styles.testimonialsInner}>
            <h2 id="testimonials-heading" className={styles.testimonialsTitle}>
              Trusted by people who don&apos;t have time to waste.
            </h2>
            <div className={styles.testimonialsGrid}>
              {TESTIMONIALS.map((t) => (
                <div key={t.author} className={styles.testimonialCard}>
                  <p className={styles.testimonialQuote}>
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <p className={styles.testimonialAuthor}>— {t.author}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ─────────────────────────────────────────── */}
        <section className={styles.ctaSection} aria-labelledby="cta-heading">
          <div className={styles.ctaInner}>
            <h2 id="cta-heading" className={styles.ctaHeadline}>
              Your face. Any frame.
              <br />
              <span className={styles.ctaHeadlineAccent}>Right now.</span>
            </h2>
            <p className={styles.ctaBody}>
              Stop guessing. Stop driving. The showroom is on your screen. The
              perfect pair is one photo away.
            </p>
            <Link href="/products" className={styles.ctaButton}>
              Try on your first frame — free <span aria-hidden="true">→</span>
            </Link>
            <p className={styles.ctaNote}>
              No signup required. Upload and see.
            </p>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
