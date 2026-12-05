import { IsEmail, IsString, MaxLength } from 'class-validator';

export class SignInDto {
  @IsEmail()
  @MaxLength(150)
  correo!: string;

  @IsString()
  @MaxLength(128)
  password!: string;
}
