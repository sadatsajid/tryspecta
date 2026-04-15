import Link from 'next/link';
import { completeSignupAction } from '@/features/auth/server/actions';
import styles from './auth-form.module.css';

interface SignupPasswordFormProps {
  email: string;
  signupToken: string;
  error?: string;
}

export function SignupPasswordForm({
  email,
  signupToken,
  error,
}: SignupPasswordFormProps) {
  return (
    <form className={styles.form} action={completeSignupAction} noValidate>
      {error ? <p className={styles.noticeError}>{error}</p> : null}
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="signupToken" value={signupToken} />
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
        Save password
      </button>
      <Link
        href={`/signup/verify?email=${encodeURIComponent(email)}`}
        className={styles.backLink}
      >
        Back to verification
      </Link>
    </form>
  );
}
