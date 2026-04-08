"use client";

import { useCallback, type FormEvent } from "react";
import Link from "next/link";
import styles from "./auth-form.module.css";

export function ResetPasswordForm() {
  const onSubmit = useCallback((e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  }, []);

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="reset-password">
          New password
        </label>
        <input
          id="reset-password"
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
        <label className={styles.label} htmlFor="reset-password-confirm">
          Confirm new password
        </label>
        <input
          id="reset-password-confirm"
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
        Reset password
      </button>
      <Link href="/login" className={styles.backLink}>
        Back to log in
      </Link>
    </form>
  );
}
