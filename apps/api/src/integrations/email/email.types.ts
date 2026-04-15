export interface SignupOtpEmailPayload {
  email: string;
  otp: string;
  expiresAt: Date;
}

export interface PasswordResetEmailPayload {
  email: string;
  resetUrl: string;
  expiresAt: Date;
}
