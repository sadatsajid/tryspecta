"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import styles from "./auth-form.module.css";

interface LoginFormProps {
  callbackUrl?: string;
  initialEmail?: string;
  error?: string;
  info?: string;
}

export function LoginForm({
  callbackUrl = "/",
  initialEmail,
  error,
  info,
}: LoginFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(error ?? null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    setSubmitError(null);

    startTransition(async () => {
      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
        callbackUrl,
      });

      if (!result || result.error) {
        setSubmitError("Invalid email or password.");
        return;
      }

      router.push(result.url ?? callbackUrl);
      router.refresh();
    });
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {info ? <p className={styles.notice}>{info}</p> : null}
      {submitError ? <p className={styles.noticeError}>{submitError}</p> : null}
      <div className={styles.field}>
        <label className={styles.label} htmlFor="login-email">
          Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          className={styles.input}
          placeholder="you@example.com"
          defaultValue={initialEmail}
          required
        />
      </div>
      <div className={styles.field}>
        <div className={styles.fieldRow}>
          <label className={styles.label} htmlFor="login-password">
            Password
          </label>
          <Link href="/forgot-password" className={styles.forgotLink}>
            Forgot password?
          </Link>
        </div>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          className={styles.input}
          placeholder="••••••••"
          required
          disabled={isPending}
        />
      </div>
      <button type="submit" className={styles.submit} disabled={isPending}>
        {isPending ? "Logging in..." : "Log in"}
      </button>
      <p className={styles.footer}>
        Don&apos;t have an account?{" "}
        <Link href="/signup" className={styles.footerLink}>
          Sign up
        </Link>
      </p>
    </form>
  );
}
