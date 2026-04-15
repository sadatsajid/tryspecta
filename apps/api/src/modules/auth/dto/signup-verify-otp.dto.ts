import { IsEmail, Matches } from 'class-validator';
import { NormalizeEmail } from './auth-dto.helpers';

export class SignupVerifyOtpDto {
  @NormalizeEmail()
  @IsEmail()
  email!: string;

  @Matches(/^\d{6}$/)
  otp!: string;
}
