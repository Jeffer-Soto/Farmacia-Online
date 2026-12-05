import { IsBoolean, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class CreateCatalogLabelDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/\S/)
  nombre!: string;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsString()
  @MaxLength(4000)
  descripcion?: string | null;
}

export class UpdateCatalogLabelDto {
  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @Matches(/\S/)
  nombre?: string;

  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(4000)
  descripcion?: string | null;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  estado?: boolean;
}
