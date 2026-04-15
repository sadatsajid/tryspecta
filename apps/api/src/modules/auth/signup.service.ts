import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { hash } from 'argon2';
import type {
  SignupCompleteResponse,
  SignupStartResponse,
  SignupVerifyOtpResponse,
} from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../../integrations/email/email.service';
import { UsersService } from '../users/users.service';
import {
  addMinutes,
  generateOpaqueToken,
  generateOtp,
  getOtpTtlMinutes,
  getSignupTokenTtlMinutes,
  hashAuthToken,
  isExpired,
  MAX_OTP_ATTEMPTS,
  normalizeEmail,
  shouldExposeAuthDebugSecrets,
} from './auth.constants';

@Injectable()
export class SignupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly emailService: EmailService,
  ) {}

  async startSignup(email: string): Promise<SignupStartResponse> {
    const normalizedEmail = normalizeEmail(email);
    const existingUser = await this.usersService.findByEmail(normalizedEmail);

    if (existingUser?.emailVerifiedAt || existingUser?.passwordHash) {
      throw new ConflictException(
        'An account with this email already exists. Try logging in instead.',
      );
    }

    const now = new Date();
    const rawOtp = generateOtp();
    const expiresAt = addMinutes(now, getOtpTtlMinutes());
    const challenge = await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationChallenge.updateMany({
        where: {
          email: normalizedEmail,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      return tx.emailVerificationChallenge.create({
        data: {
          email: normalizedEmail,
          otpHash: hashAuthToken(rawOtp),
          expiresAt,
          lastSentAt: now,
        },
      });
    });

    await this.emailService.sendSignupOtp({
      email: normalizedEmail,
      otp: rawOtp,
      expiresAt,
    });

    return {
      challengeId: challenge.id,
      expiresAt: expiresAt.toISOString(),
      ...(shouldExposeAuthDebugSecrets() ? { devOtp: rawOtp } : {}),
    };
  }

  async verifySignupOtp(
    email: string,
    otp: string,
  ): Promise<SignupVerifyOtpResponse> {
    const normalizedEmail = normalizeEmail(email);
    const now = new Date();
    const challenge = await this.prisma.emailVerificationChallenge.findFirst({
      where: {
        email: normalizedEmail,
        consumedAt: null,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!challenge) {
      throw new BadRequestException(
        'The verification code is invalid or has expired.',
      );
    }

    if (isExpired(challenge.expiresAt, now)) {
      await this.prisma.emailVerificationChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: now },
      });
      throw new BadRequestException(
        'The verification code is invalid or has expired.',
      );
    }

    if (challenge.attemptCount >= MAX_OTP_ATTEMPTS) {
      await this.prisma.emailVerificationChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: now },
      });
      throw new BadRequestException(
        'Too many incorrect attempts. Request a new verification code.',
      );
    }

    if (challenge.otpHash !== hashAuthToken(otp)) {
      const nextAttemptCount = challenge.attemptCount + 1;
      await this.prisma.emailVerificationChallenge.update({
        where: { id: challenge.id },
        data: {
          attemptCount: nextAttemptCount,
          ...(nextAttemptCount >= MAX_OTP_ATTEMPTS ? { consumedAt: now } : {}),
        },
      });

      throw new BadRequestException(
        'The verification code is invalid or has expired.',
      );
    }

    const rawSignupToken = generateOpaqueToken();
    const tokenHash = hashAuthToken(rawSignupToken);
    const expiresAt = addMinutes(now, getSignupTokenTtlMinutes());

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationChallenge.update({
        where: { id: challenge.id },
        data: {
          verifiedAt: now,
          consumedAt: now,
        },
      });

      await tx.signupCompletionToken.updateMany({
        where: {
          email: normalizedEmail,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      await tx.signupCompletionToken.create({
        data: {
          email: normalizedEmail,
          tokenHash,
          expiresAt,
        },
      });
    });

    return {
      signupToken: rawSignupToken,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async completeSignup(
    email: string,
    signupToken: string,
    password: string,
  ): Promise<SignupCompleteResponse> {
    const normalizedEmail = normalizeEmail(email);
    const now = new Date();
    const tokenHash = hashAuthToken(signupToken);
    const passwordHash = await hash(password);

    const user = await this.prisma.$transaction(async (tx) => {
      const token = await tx.signupCompletionToken.findUnique({
        where: { tokenHash },
      });

      if (
        !token ||
        token.email !== normalizedEmail ||
        token.consumedAt ||
        isExpired(token.expiresAt, now)
      ) {
        throw new BadRequestException(
          'Your signup session is invalid or has expired.',
        );
      }

      const existingUser = await tx.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (existingUser?.emailVerifiedAt || existingUser?.passwordHash) {
        throw new ConflictException(
          'An account with this email already exists. Try logging in instead.',
        );
      }

      const nextUser = existingUser
        ? await tx.user.update({
            where: { id: existingUser.id },
            data: {
              passwordHash,
              emailVerifiedAt: now,
            },
          })
        : await tx.user.create({
            data: {
              email: normalizedEmail,
              passwordHash,
              emailVerifiedAt: now,
            },
          });

      await tx.signupCompletionToken.update({
        where: { id: token.id },
        data: {
          consumedAt: now,
        },
      });

      return nextUser;
    });

    return {
      user: this.usersService.toMeResponse(user),
    };
  }
}
