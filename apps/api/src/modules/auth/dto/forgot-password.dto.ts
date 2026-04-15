import { IsEmail } from 'class-validator';
import { NormalizeEmail } from './auth-dto.helpers';

export class ForgotPasswordDto {
  @NormalizeEmail()
  @IsEmail()
  email!: string;
}
