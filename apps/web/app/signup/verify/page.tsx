import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupVerifyForm } from "@/components/auth/signup-verify-form";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { getCurrentSession } from "@/features/auth/server/session";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Verify your email",
  description: "Enter the OTP we sent to your inbox",
};

interface SignupVerifyPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SignupVerifyPage({
  searchParams,
}: SignupVerifyPageProps) {
  const session = await getCurrentSession();
  if (session?.user?.id) {
    redirect("/");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const email = getSearchParam(resolvedParams.email) ?? "";
  const error = getSearchParam(resolvedParams.error);
  const otpHint = getSearchParam(resolvedParams.otpHint);
  const status = getSearchParam(resolvedParams.status);
  const info =
    status === "code-sent"
      ? "We sent a 6-digit verification code to your email."
      : undefined;

  return (
    <div className={styles.page}>
      <MarketingHeader authCTA="signup" />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Verify your email</h1>
          <p className={styles.subtitle}>
            Enter the one-time code we sent before you choose your password.
          </p>
          <SignupVerifyForm
            email={email}
            error={error}
            info={info}
            otpHint={otpHint}
          />
        </div>
      </main>
    </div>
  );
}
