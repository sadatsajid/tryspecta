"use client";

import { useCallback, type FormEvent } from "react";
import Link from "next/link";
import styles from "./auth-form.module.css";

export function ForgotPasswordForm() {
  const onSubmit = useCallback((e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  }, []);

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="forgot-email">
          Email
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          className={styles.input}
          placeholder="you@example.com"
          required
        />
      </div>
      <button type="submit" className={styles.submit}>
        Send reset link
      </button>
      <Link href="/login" className={styles.backLink}>
        Back to log in
      </Link>
    </form>
  );
}
