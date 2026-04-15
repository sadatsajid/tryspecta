import 'server-only';

import type {
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  LoginResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  SignupCompleteRequest,
  SignupCompleteResponse,
  SignupStartRequest,
  SignupStartResponse,
  SignupVerifyOtpRequest,
  SignupVerifyOtpResponse,
} from '@repo/types';
import {
  ForgotPasswordRequestSchema,
  ForgotPasswordResponseSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  ResetPasswordRequestSchema,
  ResetPasswordResponseSchema,
  SignupCompleteRequestSchema,
  SignupCompleteResponseSchema,
  SignupStartRequestSchema,
  SignupStartResponseSchema,
  SignupVerifyOtpRequestSchema,
  SignupVerifyOtpResponseSchema,
} from '@repo/validators';
import { ApiRequestError, apiRequest } from '@/lib/server/api-client';

async function readValidatedJson<T>(
  response: Response,
  parse: (value: unknown) => T,
): Promise<T> {
  const json: unknown = await response.json();
  return parse(json);
}

function rethrowApiError(error: unknown): never {
  if (error instanceof ApiRequestError) {
    throw error;
  }

  if (error instanceof Error) {
    throw error;
  }

  throw new Error('Unexpected authentication error');
}

export async function startSignup(
  input: SignupStartRequest,
): Promise<SignupStartResponse> {
  try {
    const payload = SignupStartRequestSchema.parse(input);
    const response = await apiRequest('/auth/signup/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return readValidatedJson(response, SignupStartResponseSchema.parse);
  } catch (error) {
    rethrowApiError(error);
  }
}

export async function verifySignupOtp(
  input: SignupVerifyOtpRequest,
): Promise<SignupVerifyOtpResponse> {
  try {
    const payload = SignupVerifyOtpRequestSchema.parse(input);
    const response = await apiRequest('/auth/signup/verify-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return readValidatedJson(response, SignupVerifyOtpResponseSchema.parse);
  } catch (error) {
    rethrowApiError(error);
  }
}

export async function completeSignup(
  input: SignupCompleteRequest,
): Promise<SignupCompleteResponse> {
  try {
    const payload = SignupCompleteRequestSchema.parse(input);
    const response = await apiRequest('/auth/signup/complete', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return readValidatedJson(response, SignupCompleteResponseSchema.parse);
  } catch (error) {
    rethrowApiError(error);
  }
}

export async function loginWithCredentials(
  input: LoginRequest,
): Promise<LoginResponse> {
  try {
    const payload = LoginRequestSchema.parse(input);
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return readValidatedJson(response, LoginResponseSchema.parse);
  } catch (error) {
    rethrowApiError(error);
  }
}

export async function requestPasswordReset(
  input: ForgotPasswordRequest,
): Promise<ForgotPasswordResponse> {
  try {
    const payload = ForgotPasswordRequestSchema.parse(input);
    const response = await apiRequest('/auth/password/forgot', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return readValidatedJson(response, ForgotPasswordResponseSchema.parse);
  } catch (error) {
    rethrowApiError(error);
  }
}

export async function resetPassword(
  input: ResetPasswordRequest,
): Promise<ResetPasswordResponse> {
  try {
    const payload = ResetPasswordRequestSchema.parse(input);
    const response = await apiRequest('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return readValidatedJson(response, ResetPasswordResponseSchema.parse);
  } catch (error) {
    rethrowApiError(error);
  }
}
