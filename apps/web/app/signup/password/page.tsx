import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupPasswordForm } from "@/components/auth/signup-password-form";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { getCurrentSession } from "@/features/auth/server/session";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Set your password",
  description: "Choose a password to finish creating your account",
};

interface SignupPasswordPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SignupPasswordPage({
  searchParams,
}: SignupPasswordPageProps) {
  const session = await getCurrentSession();
  if (session?.user?.id) {
    redirect("/");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const email = getSearchParam(resolvedParams.email) ?? "";
  const signupToken = getSearchParam(resolvedParams.signupToken) ?? "";
  const error = getSearchParam(resolvedParams.error);

  return (
    <div className={styles.page}>
      <MarketingHeader authCTA="signup" />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Create your password</h1>
          <p className={styles.subtitle}>
            Your email is verified. Set a password to finish creating your
            account.
          </p>
          <SignupPasswordForm
            email={email}
            signupToken={signupToken}
            error={error}
          />
        </div>
      </main>
    </div>
  );
}
