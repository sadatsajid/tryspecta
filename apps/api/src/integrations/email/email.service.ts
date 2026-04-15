import { Injectable } from '@nestjs/common';
import type {
  PasswordResetEmailPayload,
  SignupOtpEmailPayload,
} from './email.types';

@Injectable()
export class EmailService {
  sendSignupOtp(payload: SignupOtpEmailPayload): Promise<void> {
    console.info('[email] signup otp', {
      to: payload.email,
      otp: payload.otp,
      expiresAt: payload.expiresAt.toISOString(),
    });
    return Promise.resolve();
  }

  sendPasswordReset(payload: PasswordResetEmailPayload): Promise<void> {
    console.info('[email] password reset', {
      to: payload.email,
      resetUrl: payload.resetUrl,
      expiresAt: payload.expiresAt.toISOString(),
    });
    return Promise.resolve();
  }
}
