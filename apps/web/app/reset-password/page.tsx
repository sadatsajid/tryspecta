import type { Metadata } from "next";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new password for your TrySpecta account",
};

export default function ResetPasswordPage() {
  return (
    <div className={styles.page}>
      <MarketingHeader />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Reset password</h1>
          <p className={styles.subtitle}>
            Choose a new password to secure your account.
          </p>
          <ResetPasswordForm />
        </div>
      </main>
    </div>
  );
}
