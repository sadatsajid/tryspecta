import Link from "next/link";
import { requestSignupOtpAction } from "@/features/auth/server/actions";
import styles from "./auth-form.module.css";

interface SignupFormProps {
  error?: string;
  initialEmail?: string;
}

export function SignupForm({ error, initialEmail }: SignupFormProps) {

  return (
    <form className={styles.form} action={requestSignupOtpAction} noValidate>
      {error ? <p className={styles.noticeError}>{error}</p> : null}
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
          defaultValue={initialEmail}
          required
        />
      </div>
      <button type="submit" className={styles.submit}>
        Send verification code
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
