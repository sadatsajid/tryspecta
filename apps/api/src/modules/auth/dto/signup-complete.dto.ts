import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { NormalizeEmail } from './auth-dto.helpers';

export class SignupCompleteDto {
  @NormalizeEmail()
  @IsEmail()
  email!: string;

  @IsString()
  signupToken!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}
