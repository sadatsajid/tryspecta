import { Injectable } from '@nestjs/common';
import type {
  ForgotPasswordResponse,
  LoginResponse,
  ResetPasswordResponse,
  SignupCompleteResponse,
  SignupStartResponse,
  SignupVerifyOtpResponse,
} from '@repo/types';
import { LoginService } from './login.service';
import { PasswordResetService } from './password-reset.service';
import { SignupService } from './signup.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly signupService: SignupService,
    private readonly loginService: LoginService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  startSignup(email: string): Promise<SignupStartResponse> {
    return this.signupService.startSignup(email);
  }

  verifySignupOtp(
    email: string,
    otp: string,
  ): Promise<SignupVerifyOtpResponse> {
    return this.signupService.verifySignupOtp(email, otp);
  }

  completeSignup(
    email: string,
    signupToken: string,
    password: string,
  ): Promise<SignupCompleteResponse> {
    return this.signupService.completeSignup(email, signupToken, password);
  }

  login(email: string, password: string): Promise<LoginResponse> {
    return this.loginService.login(email, password);
  }

  requestPasswordReset(email: string): Promise<ForgotPasswordResponse> {
    return this.passwordResetService.requestPasswordReset(email);
  }

  resetPassword(
    token: string,
    password: string,
  ): Promise<ResetPasswordResponse> {
    return this.passwordResetService.resetPassword(token, password);
  }
}
