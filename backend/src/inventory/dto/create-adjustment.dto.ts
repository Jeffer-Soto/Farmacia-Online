import { Type } from 'class-transformer';
import { IsIn, IsInt, IsString, Matches, MaxLength, Min, MinLength, NotEquals } from 'class-validator';

export class CreateAdjustmentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idLote!: number;

  @Type(() => Number)
  @IsInt()
  @NotEquals(0)
  cantidadDelta!: number;

  @IsString()
  @MinLength(1)
  @Matches(/\S/)
  @IsIn(['ajuste', 'merma'])
  motivo!: 'ajuste' | 'merma';

  @IsString()
  @MinLength(1)
  @MaxLength(250)
  @Matches(/\S/)
  justificacion!: string;
}
