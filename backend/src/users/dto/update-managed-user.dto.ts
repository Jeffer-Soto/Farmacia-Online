import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ASSIGNABLE_ROLES } from './admin-user-query.dto';
import type { AssignableRole } from './admin-user-query.dto';

export class UpdateManagedUserDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  apellidos?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  correo?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9+() -]{7,20}$/)
  telefono?: string;

  @IsOptional()
  @IsIn(ASSIGNABLE_ROLES)
  rol?: AssignableRole;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === 'true' ? true : value === 'false' ? false : value)
  @IsBoolean()
  estado?: boolean;
}
