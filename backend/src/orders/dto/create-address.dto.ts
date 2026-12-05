import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateAddressDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  provincia!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  canton!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  distrito!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(255)
  direccionExacta!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  codigoPostal?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  referencia?: string | null;
}
