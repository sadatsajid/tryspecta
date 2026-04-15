import { Injectable, UnauthorizedException } from '@nestjs/common';
import { verify } from 'argon2';
import type { LoginResponse } from '@repo/types';
import { UsersService } from '../users/users.service';
import { normalizeEmail } from './auth.constants';

@Injectable()
export class LoginService {
  constructor(private readonly usersService: UsersService) {}

  async login(email: string, password: string): Promise<LoginResponse> {
    const normalizedEmail = normalizeEmail(email);
    const user = await this.usersService.findByEmail(normalizedEmail);

    if (!user?.passwordHash || !user.emailVerifiedAt) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await verify(user.passwordHash, password);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return { user: this.usersService.toMeResponse(user) };
  }
}
