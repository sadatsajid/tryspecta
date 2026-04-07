"use client";

import { useCallback, type FormEvent } from "react";
import Link from "next/link";
import styles from "./auth-form.module.css";

export function LoginForm() {
  const onSubmit = useCallback((e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  }, []);

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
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
        />
      </div>
      <button type="submit" className={styles.submit}>
        Log in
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
