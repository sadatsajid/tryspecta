import Link from "next/link";
import { resetPasswordAction } from "@/features/auth/server/actions";
import styles from "./auth-form.module.css";

interface ResetPasswordFormProps {
  email?: string;
  token?: string;
  error?: string;
}

export function ResetPasswordForm({
  email,
  token,
  error,
}: ResetPasswordFormProps) {
  const isDisabled = !token;

  return (
    <form className={styles.form} action={resetPasswordAction} noValidate>
      {error ? <p className={styles.noticeError}>{error}</p> : null}
      {!token ? (
        <p className={styles.noticeError}>
          This reset link is missing or invalid. Request a new one to continue.
        </p>
      ) : null}
      <input type="hidden" name="email" value={email ?? ""} />
      <input type="hidden" name="token" value={token ?? ""} />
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
          disabled={isDisabled}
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
          disabled={isDisabled}
        />
      </div>
      <button type="submit" className={styles.submit} disabled={isDisabled}>
        Reset password
      </button>
      <Link href="/login" className={styles.backLink}>
        Back to log in
      </Link>
    </form>
  );
}
