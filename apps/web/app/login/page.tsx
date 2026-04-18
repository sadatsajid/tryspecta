import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingHeader } from "@/components/landing/marketing-header";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentSession } from "@/features/auth/server/session";
import styles from "@/components/auth/auth-page.module.css";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to your TrySpecta account",
};

interface LoginPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function getStatusMessage(status: string | undefined): string | undefined {
  if (status === "signup-complete") {
    return "Your account is ready. Log in with the password you just created.";
  }

  if (status === "password-reset") {
    return "Password updated. Log in with your new password.";
  }

  return undefined;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const callbackUrl = getSearchParam(resolvedParams.callbackUrl);
  const session = await getCurrentSession();
  if (session?.user?.id) {
    redirect(callbackUrl ?? "/");
  }

  const initialEmail = getSearchParam(resolvedParams.email);
  const status = getSearchParam(resolvedParams.status);

  return (
    <div className={styles.page}>
      <MarketingHeader authCTA="login" />
      <main className={styles.main}>
        <div className={styles.shell}>
          <h1 className={styles.title}>Welcome back</h1>
          <p className={styles.subtitle}>
            Sign in to continue shopping and manage your eyewear.
          </p>
          <LoginForm
            callbackUrl={callbackUrl}
            initialEmail={initialEmail}
            info={getStatusMessage(status)}
          />
        </div>
      </main>
    </div>
  );
}
