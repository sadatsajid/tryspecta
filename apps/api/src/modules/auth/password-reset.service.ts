import { BadRequestException, Injectable } from '@nestjs/common';
import { hash } from 'argon2';
import type {
  ForgotPasswordResponse,
  ResetPasswordResponse,
} from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';
import { EmailService } from '../../integrations/email/email.service';
import {
  addMinutes,
  generateOpaqueToken,
  getAppBaseUrl,
  getResetTokenTtlMinutes,
  hashAuthToken,
  isExpired,
  normalizeEmail,
  shouldExposeAuthDebugSecrets,
} from './auth.constants';

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async requestPasswordReset(email: string): Promise<ForgotPasswordResponse> {
    const normalizedEmail = normalizeEmail(email);
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user?.passwordHash || !user.emailVerifiedAt) {
      return { sent: true };
    }

    const now = new Date();
    const rawToken = generateOpaqueToken();
    const tokenHash = hashAuthToken(rawToken);
    const expiresAt = addMinutes(now, getResetTokenTtlMinutes());

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetChallenge.updateMany({
        where: {
          userId: user.id,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      await tx.passwordResetChallenge.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    const resetUrl = new URL('/reset-password', getAppBaseUrl());
    resetUrl.searchParams.set('token', rawToken);
    resetUrl.searchParams.set('email', normalizedEmail);

    await this.emailService.sendPasswordReset({
      email: normalizedEmail,
      resetUrl: resetUrl.toString(),
      expiresAt,
    });

    return {
      sent: true,
      ...(shouldExposeAuthDebugSecrets() ? { devResetToken: rawToken } : {}),
    };
  }

  async resetPassword(
    token: string,
    password: string,
  ): Promise<ResetPasswordResponse> {
    const now = new Date();
    const tokenHash = hashAuthToken(token);
    const challenge = await this.prisma.passwordResetChallenge.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !challenge ||
      challenge.consumedAt ||
      isExpired(challenge.expiresAt, now)
    ) {
      throw new BadRequestException('Reset link is invalid or has expired');
    }

    const passwordHash = await hash(password);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: challenge.userId },
        data: { passwordHash },
      });

      await tx.passwordResetChallenge.updateMany({
        where: {
          userId: challenge.userId,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });
    });

    return { reset: true };
  }
}
