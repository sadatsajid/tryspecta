import type { Metadata } from "next";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { LoginForm } from "@/components/auth/login-form";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to your TrySpecta account",
};

export default function LoginPage() {
  return (
    <div className={styles.page}>
      <MarketingHeader authCTA="login" />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Welcome back</h1>
          <p className={styles.subtitle}>
            Sign in to continue shopping and manage your eyewear.
          </p>
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
