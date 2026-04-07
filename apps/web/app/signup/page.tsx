import type { Metadata } from "next";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { SignupForm } from "@/components/auth/signup-form";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a TrySpecta account",
};

export default function SignupPage() {
  return (
    <div className={styles.page}>
      <MarketingHeader authCTA="signup" />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Create your account</h1>
          <p className={styles.subtitle}>
            Join to save frames, track orders, and try styles virtually when
            available.
          </p>
          <SignupForm />
        </div>
      </main>
    </div>
  );
}
