import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';

export class CreateLotDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idProducto!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  @Matches(/\S/)
  numeroLote!: string;

  @IsDateString()
  fechaVencimiento!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidadInicial!: number;
}
