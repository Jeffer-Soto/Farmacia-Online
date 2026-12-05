import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateProductDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idCategoria!: number;

  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idMarca?: number | null;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Matches(/\S/)
  codigo!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(150)
  @Matches(/\S/)
  nombre!: string;

  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(4000)
  descripcion?: string | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  precio!: number;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cantidadMinima = 0;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  requiereReceta = false;

  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(500)
  imagenUrl?: string | null;
}
