import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getCurrentSession } from "@/features/auth/server/session";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new password for your TrySpecta account",
};

interface ResetPasswordPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const session = await getCurrentSession();
  if (session?.user?.id) {
    redirect("/");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const token = getSearchParam(resolvedParams.token);
  const email = getSearchParam(resolvedParams.email);
  const error = getSearchParam(resolvedParams.error);

  return (
    <div className={styles.page}>
      <MarketingHeader />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Reset password</h1>
          <p className={styles.subtitle}>
            Choose a new password to secure your account.
          </p>
          <ResetPasswordForm email={email} token={token} error={error} />
        </div>
      </main>
    </div>
  );
}
