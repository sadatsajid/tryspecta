'use server';

import { revalidatePath } from 'next/cache';
import { redirect, unstable_rethrow } from 'next/navigation';
import {
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  SignupCompleteRequestSchema,
  SignupStartRequestSchema,
  SignupVerifyOtpRequestSchema,
  UpdateProfileRequestSchema,
} from '@repo/validators';
import {
  completeSignup,
  requestPasswordReset,
  resetPassword,
  startSignup,
  verifySignupOtp,
} from './auth-api';
import { updateMeForCurrentRequest } from './me-api';

function readFormValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function buildUrl(
  pathname: string,
  params: Record<string, string | undefined>,
): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value) {
      searchParams.set(key, value);
    }
  }

  const query = searchParams.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export async function requestSignupOtpAction(formData: FormData): Promise<void> {
  const email = readFormValue(formData, 'email');
  const parsed = SignupStartRequestSchema.safeParse({ email });

  if (!parsed.success) {
    redirect(
      buildUrl('/signup', {
        email,
        error: 'Enter a valid email address.',
      }),
    );
  }

  try {
    const result = await startSignup(parsed.data);
    redirect(
      buildUrl('/signup/verify', {
        email: parsed.data.email,
        status: 'code-sent',
        otpHint: result.devOtp,
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    redirect(
      buildUrl('/signup', {
        email: parsed.data.email,
        error: getErrorMessage(
          error,
          'Unable to start signup right now. Please try again.',
        ),
      }),
    );
  }
}

export async function verifySignupOtpAction(formData: FormData): Promise<void> {
  const email = readFormValue(formData, 'email');
  const otp = readFormValue(formData, 'otp');
  const parsed = SignupVerifyOtpRequestSchema.safeParse({ email, otp });

  if (!parsed.success) {
    redirect(
      buildUrl('/signup/verify', {
        email,
        error: 'Enter the 6-digit verification code.',
      }),
    );
  }

  try {
    const result = await verifySignupOtp(parsed.data);
    redirect(
      buildUrl('/signup/password', {
        email: parsed.data.email,
        signupToken: result.signupToken,
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    redirect(
      buildUrl('/signup/verify', {
        email: parsed.data.email,
        error: getErrorMessage(
          error,
          'We could not verify that code. Please try again.',
        ),
      }),
    );
  }
}

export async function completeSignupAction(formData: FormData): Promise<void> {
  const email = readFormValue(formData, 'email');
  const signupToken = readFormValue(formData, 'signupToken');
  const password = readFormValue(formData, 'password');
  const passwordConfirm = readFormValue(formData, 'passwordConfirm');

  if (password !== passwordConfirm) {
    redirect(
      buildUrl('/signup/password', {
        email,
        signupToken,
        error: 'Passwords do not match.',
      }),
    );
  }

  const parsed = SignupCompleteRequestSchema.safeParse({
    email,
    signupToken,
    password,
  });

  if (!parsed.success) {
    redirect(
      buildUrl('/signup/password', {
        email,
        signupToken,
        error: 'Choose a password with at least 8 characters.',
      }),
    );
  }

  try {
    await completeSignup(parsed.data);
    redirect(
      buildUrl('/login', {
        email: parsed.data.email,
        status: 'signup-complete',
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    redirect(
      buildUrl('/signup/password', {
        email,
        signupToken,
        error: getErrorMessage(
          error,
          'We could not finish creating your account. Please try again.',
        ),
      }),
    );
  }
}

export async function requestPasswordResetAction(
  formData: FormData,
): Promise<void> {
  const email = readFormValue(formData, 'email');
  const parsed = ForgotPasswordRequestSchema.safeParse({ email });

  if (!parsed.success) {
    redirect(
      buildUrl('/forgot-password', {
        email,
        error: 'Enter a valid email address.',
      }),
    );
  }

  try {
    const result = await requestPasswordReset(parsed.data);
    redirect(
      buildUrl('/forgot-password', {
        email: parsed.data.email,
        status: 'sent',
        resetTokenHint: result.devResetToken,
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    redirect(
      buildUrl('/forgot-password', {
        email: parsed.data.email,
        error: getErrorMessage(
          error,
          'We could not send a reset link right now. Please try again.',
        ),
      }),
    );
  }
}

export async function resetPasswordAction(formData: FormData): Promise<void> {
  const email = readFormValue(formData, 'email');
  const token = readFormValue(formData, 'token');
  const password = readFormValue(formData, 'password');
  const passwordConfirm = readFormValue(formData, 'passwordConfirm');

  if (password !== passwordConfirm) {
    redirect(
      buildUrl('/reset-password', {
        email,
        token,
        error: 'Passwords do not match.',
      }),
    );
  }

  const parsed = ResetPasswordRequestSchema.safeParse({
    token,
    password,
  });

  if (!parsed.success) {
    redirect(
      buildUrl('/reset-password', {
        email,
        token,
        error: 'Choose a password with at least 8 characters.',
      }),
    );
  }

  try {
    await resetPassword(parsed.data);
    redirect(
      buildUrl('/login', {
        email,
        status: 'password-reset',
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    redirect(
      buildUrl('/reset-password', {
        email,
        token,
        error: getErrorMessage(
          error,
          'We could not reset that password. Request a new link and try again.',
        ),
      }),
    );
  }
}

export async function updateProfileAction(formData: FormData): Promise<void> {
  const fullName = readFormValue(formData, 'fullName');
  const genderRaw = readFormValue(formData, 'gender');
  const parsed = UpdateProfileRequestSchema.safeParse({
    fullName,
    gender: genderRaw ? genderRaw : null,
  });

  if (!parsed.success) {
    redirect(
      buildUrl('/profile', {
        error: parsed.error.issues[0]?.message ?? 'Enter a valid full name.',
      }),
    );
  }

  try {
    await updateMeForCurrentRequest(parsed.data);
    revalidatePath('/');
    revalidatePath('/profile');
    revalidatePath('/settings');
    redirect(
      buildUrl('/profile', {
        status: 'saved',
      }),
    );
  } catch (error) {
    unstable_rethrow(error);
    redirect(
      buildUrl('/profile', {
        error: getErrorMessage(
          error,
          'We could not save your profile right now. Please try again.',
        ),
      }),
    );
  }
}
