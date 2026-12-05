import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AssociateProductDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigoProveedor?: string | null;
}
