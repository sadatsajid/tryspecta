import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  ForgotPasswordResponse,
  LoginResponse,
  ResetPasswordResponse,
  SignupCompleteResponse,
  SignupStartResponse,
  SignupVerifyOtpResponse,
} from '@repo/types';
import {
  ForgotPasswordResponseSchema,
  LoginResponseSchema,
  ResetPasswordResponseSchema,
  SignupCompleteResponseSchema,
  SignupStartResponseSchema,
  SignupVerifyOtpResponseSchema,
} from '@repo/validators';
import { AuthService } from './auth.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SignupCompleteDto } from './dto/signup-complete.dto';
import { SignupStartDto } from './dto/signup-start.dto';
import { SignupVerifyOtpDto } from './dto/signup-verify-otp.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup/start')
  @ApiOperation({ summary: 'Send email verification OTP for signup' })
  async startSignup(@Body() dto: SignupStartDto): Promise<SignupStartResponse> {
    return SignupStartResponseSchema.parse(
      await this.authService.startSignup(dto.email),
    );
  }

  @Post('signup/verify-otp')
  @ApiOperation({
    summary: 'Verify signup OTP and mint signup completion token',
  })
  async verifySignupOtp(
    @Body() dto: SignupVerifyOtpDto,
  ): Promise<SignupVerifyOtpResponse> {
    return SignupVerifyOtpResponseSchema.parse(
      await this.authService.verifySignupOtp(dto.email, dto.otp),
    );
  }

  @Post('signup/complete')
  @ApiOperation({ summary: 'Set password and finish signup' })
  async completeSignup(
    @Body() dto: SignupCompleteDto,
  ): Promise<SignupCompleteResponse> {
    return SignupCompleteResponseSchema.parse(
      await this.authService.completeSignup(
        dto.email,
        dto.signupToken,
        dto.password,
      ),
    );
  }

  @Post('login')
  @ApiOperation({ summary: 'Verify email/password credentials' })
  async login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return LoginResponseSchema.parse(
      await this.authService.login(dto.email, dto.password),
    );
  }

  @Post('password/forgot')
  @ApiOperation({ summary: 'Request a password reset link' })
  async requestPasswordReset(
    @Body() dto: ForgotPasswordDto,
  ): Promise<ForgotPasswordResponse> {
    return ForgotPasswordResponseSchema.parse(
      await this.authService.requestPasswordReset(dto.email),
    );
  }

  @Post('password/reset')
  @ApiOperation({ summary: 'Reset a password with a one-time token' })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
  ): Promise<ResetPasswordResponse> {
    return ResetPasswordResponseSchema.parse(
      await this.authService.resetPassword(dto.token, dto.password),
    );
  }
}
