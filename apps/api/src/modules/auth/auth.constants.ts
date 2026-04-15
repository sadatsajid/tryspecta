import { createHash, randomBytes, randomInt } from 'node:crypto';

export const MAX_OTP_ATTEMPTS = 5;
const DEFAULT_OTP_TTL_MINUTES = 10;
const DEFAULT_SIGNUP_TOKEN_TTL_MINUTES = 15;
const DEFAULT_RESET_TOKEN_TTL_MINUTES = 30;

function readMinutesEnv(name: string, fallback: number): number {
  const rawValue = process.env[name];
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive number of minutes`);
  }

  return Math.floor(parsed);
}

export function getOtpTtlMinutes(): number {
  return readMinutesEnv('AUTH_OTP_TTL_MINUTES', DEFAULT_OTP_TTL_MINUTES);
}

export function getSignupTokenTtlMinutes(): number {
  return readMinutesEnv(
    'AUTH_SIGNUP_TOKEN_TTL_MINUTES',
    DEFAULT_SIGNUP_TOKEN_TTL_MINUTES,
  );
}

export function getResetTokenTtlMinutes(): number {
  return readMinutesEnv(
    'AUTH_RESET_TOKEN_TTL_MINUTES',
    DEFAULT_RESET_TOKEN_TTL_MINUTES,
  );
}

export function getAppBaseUrl(): string {
  return (
    process.env.APP_BASE_URL ??
    process.env.NEXTAUTH_URL ??
    'http://localhost:3000'
  );
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function generateOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashAuthToken(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function shouldExposeAuthDebugSecrets(): boolean {
  return process.env.NODE_ENV !== 'production';
}
