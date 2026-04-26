import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MarketingFooter } from "@/components/landing/marketing-footer";
import { MarketingHeader } from "@/components/landing/marketing-header";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "About TrySpecta",
  description:
    "We built the end of the trip to the store. See yourself in any frame, before you ever wear it.",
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

const VALUES = [
  {
    title: "Try it first.",
    body: "Every buying decision about eyewear should start with seeing yourself wearing the frame — not hoping for the best when the box arrives.",
  },
  {
    title: "Your face. Your data.",
    body: "Your photo is private by design. No public links. No indefinite storage. Controlled access from the moment you upload to the moment you're done.",
  },
  {
    title: "Honest technology.",
    body: "No live AR gimmicks. No smoke and mirrors. Just a believable, high-quality preview that earns your trust before you spend your money.",
  },
] as const;

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Consent",
    body: "You agree how your photo is used before anything leaves your device. Transparency first — always.",
  },
  {
    step: "02",
    title: "Upload",
    body: "Fast pre-validation in the browser. Server-side checks for size, format, and quality. Your time isn't wasted on bad inputs.",
  },
  {
    step: "03",
    title: "Generate",
    body: "Your preview is prepared asynchronously — the site stays fast while AI does the work. Try-on only activates when quality is confirmed.",
  },
  {
    step: "04",
    title: "Decide",
    body: "View the result. Compare past try-ons if you're signed in. Add to cart when it feels right. Not before.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <MarketingHeader aboutPage />
      <main className={styles.main} id="main-content">

        {/* ── Hero ──────────────────────────────────────────────── */}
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
            <p className={styles.heroEyebrow}>About TrySpecta</p>
            <h1 id="about-hero-title" className={styles.heroTitle}>
              We asked a simple question.
            </h1>
            <p className={styles.heroBody}>
              How will this look on me? It sounds small. But for anyone who has
              ever left an optical store unsure — or bought online and hoped for
              the best — it&apos;s everything. We made sure you&apos;d never
              have to guess again.
            </p>
          </div>
        </section>

        {/* ── Origin (dark) ─────────────────────────────────────── */}
        <section className={styles.origin} aria-labelledby="origin-heading">
          <div className={styles.originInner}>
            <p className={styles.originQuote}>
              &ldquo;For a hundred years, choosing glasses meant going
              somewhere.&rdquo;
            </p>
            <div className={styles.originBody}>
              <h2 id="origin-heading" className={styles.originTitle}>
                Why we built this.
              </h2>
              <p>
                Static product photos never answer the question shoppers
                actually ask. A store visit costs a Saturday and ends with a
                decision you&apos;re 60% confident in.
              </p>
              <p>
                We set out to build something different — a glasses-first store
                where the mirror comes to you. Where try-on is the core product,
                not a feature bolted on at the end.
              </p>
            </div>
          </div>
        </section>

        {/* ── Values ────────────────────────────────────────────── */}
        <section className={styles.values} aria-labelledby="values-heading">
          <div className={styles.valuesInner}>
            <p className={styles.valuesSectionEyebrow}>What we stand for</p>
            <h2 id="values-heading" className={styles.valuesSectionTitle}>
              Three things we&apos;ll never compromise.
            </h2>
            <div className={styles.valuesGrid}>
              {VALUES.map((v) => (
                <div key={v.title} className={styles.valueCard}>
                  <h3 className={styles.valueTitle}>{v.title}</h3>
                  <p className={styles.valueBody}>{v.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How It Works ──────────────────────────────────────── */}
        <section className={styles.process} aria-labelledby="process-heading">
          <div className={styles.processInner}>
            <p className={styles.processSectionEyebrow}>How it works</p>
            <h2 id="process-heading" className={styles.processSectionTitle}>
              From selfie to certainty.
              <br />
              <span className={styles.processTitleAccent}>
                In four steps.
              </span>
            </h2>
            <div className={styles.stepsGrid}>
              {HOW_IT_WORKS.map((s) => (
                <div key={s.step} className={styles.stepCard}>
                  <span className={styles.stepNumber}>{s.step}</span>
                  <h3 className={styles.stepTitle}>{s.title}</h3>
                  <p className={styles.stepBody}>{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Privacy ───────────────────────────────────────────── */}
        <section className={styles.privacy} aria-labelledby="privacy-heading">
          <div className={styles.privacyInner}>
            <p className={styles.privacyEyebrow}>Privacy</p>
            <h2 id="privacy-heading" className={styles.privacyTitle}>
              Your photo is not a product.
            </h2>
            <p className={styles.privacyBody}>
              Access to try-on output is controlled through short-lived links.
              Retention and cleanup are part of the product — not an
              afterthought. Guests can explore try-on freely; an account attaches
              history when you want it, without a forced wall on the first visit.
            </p>
          </div>
        </section>

        {/* ── Mission CTA ───────────────────────────────────────── */}
        <section className={styles.mission} aria-labelledby="mission-heading">
          <div className={styles.missionInner}>
            <h2 id="mission-heading" className={styles.missionTitle}>
              The end of the trip to the store.
            </h2>
            <p className={styles.missionBody}>
              That&apos;s what we&apos;re building. Not just a better try-on
              widget. A fundamentally different way to buy eyewear — one where
              the decision belongs to you, made in your own time, in your own
              light, on your own face.
            </p>
            <Link href="/products" className={styles.missionCta}>
              See it for yourself <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

      </main>
      <MarketingFooter aboutPage />
    </div>
  );
}
