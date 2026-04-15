import Link from 'next/link';
import { verifySignupOtpAction } from '@/features/auth/server/actions';
import { VerificationCodeInput } from './otp-input';
import styles from './auth-form.module.css';

interface SignupVerifyFormProps {
  email: string;
  error?: string;
  info?: string;
  otpHint?: string;
}

export function SignupVerifyForm({
  email,
  error,
  info,
  otpHint,
}: SignupVerifyFormProps) {
  const infoId = info ? 'signup-verify-info' : undefined;
  const errorId = error ? 'signup-verify-error' : undefined;
  const describedBy = [infoId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <form className={styles.form} action={verifySignupOtpAction} noValidate>
      {info ? (
        <p id={infoId} className={styles.notice}>
          {info}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.noticeError}>
          {error}
        </p>
      ) : null}
      {otpHint ? (
        <p className={styles.hint}>
          Dev OTP: <span className={styles.code}>{otpHint}</span>
        </p>
      ) : null}
      <input type="hidden" name="email" value={email} />
      <div className={styles.field}>
        <label className={styles.label} htmlFor="verify-email">
          Email
        </label>
        <input
          id="verify-email"
          name="emailDisplay"
          type="email"
          className={styles.input}
          defaultValue={email}
          disabled
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="signup-otp">
          Verification code
        </label>
        <VerificationCodeInput
          id="signup-otp"
          name="otp"
          required
          hasError={Boolean(error)}
          describedBy={describedBy}
        />
      </div>
      <button type="submit" className={styles.submit}>
        Verify email
      </button>
      <p className={styles.footer}>
        Need a new code?{' '}
        <Link href={`/signup?email=${encodeURIComponent(email)}`} className={styles.footerLink}>
          Start over
        </Link>
      </p>
    </form>
  );
}
