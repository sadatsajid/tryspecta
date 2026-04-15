import Link from "next/link";
import { requestPasswordResetAction } from "@/features/auth/server/actions";
import styles from "./auth-form.module.css";

interface ForgotPasswordFormProps {
  error?: string;
  info?: string;
  initialEmail?: string;
  resetTokenHint?: string;
}

export function ForgotPasswordForm({
  error,
  info,
  initialEmail,
  resetTokenHint,
}: ForgotPasswordFormProps) {

  return (
    <form className={styles.form} action={requestPasswordResetAction} noValidate>
      {info ? <p className={styles.notice}>{info}</p> : null}
      {error ? <p className={styles.noticeError}>{error}</p> : null}
      {resetTokenHint ? (
        <p className={styles.hint}>
          Dev reset token: <span className={styles.code}>{resetTokenHint}</span>
        </p>
      ) : null}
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
          defaultValue={initialEmail}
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
