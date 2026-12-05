import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class RegisterCustomerDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  nombre!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  apellidos!: string;

  @IsEmail()
  @MaxLength(150)
  correo!: string;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsString()
  @Matches(/^[0-9+() -]{7,20}$/)
  telefono?: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password!: string;
}
