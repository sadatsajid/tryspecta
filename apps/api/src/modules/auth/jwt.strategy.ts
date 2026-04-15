import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import type { MeResponse } from '@repo/types';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DEV_INTERNAL_API_JWT_SECRET_FALLBACK } from '../../config/internal-api-jwt-dev-fallback';
import { UsersService } from '../users/users.service';

type JwtPayload = {
  sub: string;
};

function readJwtSecret(): string {
  const fromEnv = process.env.INTERNAL_API_JWT_SECRET;
  if (fromEnv) {
    return fromEnv;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'INTERNAL_API_JWT_SECRET is required for authenticated routes',
    );
  }
  console.warn(
    '[api] INTERNAL_API_JWT_SECRET is unset; using dev fallback. Set it in .env for production-like JWTs.',
  );
  return DEV_INTERNAL_API_JWT_SECRET_FALLBACK;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: readJwtSecret(),
    });
  }

  async validate(payload: JwtPayload): Promise<MeResponse> {
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException();
    }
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
