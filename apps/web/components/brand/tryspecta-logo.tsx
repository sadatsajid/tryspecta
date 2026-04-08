import Image from "next/image";
import Link from "next/link";
import styles from "./tryspecta-logo.module.css";

const LOGO_DIMENSIONS = {
  header: {
    src: "/brand/tryspecta-wordmark.svg",
    width: 640,
    height: 140,
    className: styles.headerImage,
  },
  footer: {
    src: "/brand/tryspecta-logo.svg",
    width: 560,
    height: 320,
    className: styles.footerImage,
  },
} as const;

export type TrySpectaLogoProps = {
  priority?: boolean;
  size?: keyof typeof LOGO_DIMENSIONS;
  /** Render mark in light colors (for dark backgrounds). */
  onDark?: boolean;
};

export function TrySpectaLogo({
  priority = false,
  size = "header",
  onDark = false,
}: TrySpectaLogoProps) {
  const dimensions = LOGO_DIMENSIONS[size];

  return (
    <Link href="/" className={styles.link} aria-label="TrySpecta home">
      <Image
        src={dimensions.src}
        alt="TrySpecta"
        width={dimensions.width}
        height={dimensions.height}
        priority={priority}
        unoptimized
        className={`${styles.image} ${dimensions.className} ${onDark ? styles.onDark : ""}`}
      />
    </Link>
  );
}
