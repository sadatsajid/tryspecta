import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getCurrentSession } from "@/features/auth/server/session";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset your TrySpecta account password",
};

interface ForgotPasswordPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const session = await getCurrentSession();
  if (session?.user?.id) {
    redirect("/");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const email = getSearchParam(resolvedParams.email);
  const error = getSearchParam(resolvedParams.error);
  const status = getSearchParam(resolvedParams.status);
  const resetTokenHint = getSearchParam(resolvedParams.resetTokenHint);
  const info =
    status === "sent"
      ? "If an account exists for that email, we sent a reset link."
      : undefined;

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
          <ForgotPasswordForm
            error={error}
            info={info}
            initialEmail={email}
            resetTokenHint={resetTokenHint}
          />
        </div>
      </main>
    </div>
  );
}
