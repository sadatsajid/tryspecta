import { IsEmail } from 'class-validator';
import { NormalizeEmail } from './auth-dto.helpers';

export class SignupStartDto {
  @NormalizeEmail()
  @IsEmail()
  email!: string;
}
