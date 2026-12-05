import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ROLE_NAMES } from '../../auth/role-name';
import type { RoleName } from '../../auth/role-name';

export class AdminUserQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  query?: string;

  @IsOptional()
  @IsIn(ROLE_NAMES)
  rol?: RoleName;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === 'true' ? true : value === 'false' ? false : value)
  @IsBoolean()
  estado?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 25;
}

export const ASSIGNABLE_ROLES = ['Dependiente', 'Farmaceutico'] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export class CreateManagedUserDto {
  @IsString()
  @MaxLength(100)
  nombre!: string;

  @IsString()
  @MaxLength(100)
  apellidos!: string;

  @IsEmail()
  @MaxLength(150)
  correo!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  telefono?: string;

  @IsString()
  @MaxLength(128)
  password!: string;

  @IsIn(ASSIGNABLE_ROLES)
  rol!: AssignableRole;
}
