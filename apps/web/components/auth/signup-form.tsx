"use client";

import { useCallback, type FormEvent } from "react";
import Link from "next/link";
import styles from "./auth-form.module.css";

export function SignupForm() {
  const onSubmit = useCallback((e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  }, []);

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="signup-name">
          Full name
        </label>
        <input
          id="signup-name"
          name="name"
          type="text"
          autoComplete="name"
          className={styles.input}
          placeholder="Jane Doe"
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="signup-email">
          Email
        </label>
        <input
          id="signup-email"
          name="email"
          type="email"
          autoComplete="email"
          className={styles.input}
          placeholder="you@example.com"
          required
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="signup-password">
          Password
        </label>
        <input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          className={styles.input}
          placeholder="••••••••"
          required
          minLength={8}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="signup-password-confirm">
          Confirm password
        </label>
        <input
          id="signup-password-confirm"
          name="passwordConfirm"
          type="password"
          autoComplete="new-password"
          className={styles.input}
          placeholder="••••••••"
          required
          minLength={8}
        />
      </div>
      <button type="submit" className={styles.submit}>
        Create account
      </button>
      <p className={styles.footer}>
        Already have an account?{" "}
        <Link href="/login" className={styles.footerLink}>
          Log in
        </Link>
      </p>
    </form>
  );
}
