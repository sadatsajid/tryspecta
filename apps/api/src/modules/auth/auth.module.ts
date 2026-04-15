import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule } from '../../prisma/prisma.module';
import { EmailModule } from '../../integrations/email/email.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { LoginService } from './login.service';
import { PasswordResetService } from './password-reset.service';
import { SignupService } from './signup.service';

@Module({
  imports: [
    PrismaModule,
    EmailModule,
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    SignupService,
    LoginService,
    PasswordResetService,
    JwtStrategy,
  ],
  exports: [PassportModule],
})
export class AuthModule {}
