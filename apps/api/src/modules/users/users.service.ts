import { Injectable } from '@nestjs/common';
import type { User, UserGender } from '@prisma/client';
import type { MeResponse } from '@repo/types';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async updateProfile(
    userId: string,
    input: {
      fullName: string;
      gender: UserGender | null;
    },
  ): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        fullName: input.fullName.trim(),
        gender: input.gender,
      },
    });
  }

  toMeResponse(
    user: Pick<
      User,
      'id' | 'email' | 'fullName' | 'gender' | 'createdAt' | 'emailVerifiedAt'
    >,
  ): MeResponse {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      gender: user.gender,
      createdAt: user.createdAt.toISOString(),
      emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
    };
  }
}
