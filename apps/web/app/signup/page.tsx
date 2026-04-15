import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { SignupForm } from "@/components/auth/signup-form";
import { getCurrentSession } from "@/features/auth/server/session";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create a TrySpecta account",
};

interface SignupPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const session = await getCurrentSession();
  if (session?.user?.id) {
    redirect("/");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const email = getSearchParam(resolvedParams.email);
  const error = getSearchParam(resolvedParams.error);

  return (
    <div className={styles.page}>
      <MarketingHeader authCTA="signup" />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Create your account</h1>
          <p className={styles.subtitle}>
            Start with your email and we&apos;ll send you a verification code
            before you choose a password.
          </p>
          <SignupForm error={error} initialEmail={email} />
        </div>
      </main>
    </div>
  );
}
