import type { Metadata } from "next";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset your TrySpecta account password",
};

export default function ForgotPasswordPage() {
  return (
    <div className={styles.page}>
      <MarketingHeader />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Forgot password</h1>
          <p className={styles.subtitle}>
            Enter your email and we&apos;ll send you a link to reset your
            password.
          </p>
          <ForgotPasswordForm />
        </div>
      </main>
    </div>
  );
}
