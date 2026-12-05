import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsInt, Max, Min, ValidateIf, ValidateNested } from 'class-validator';

export class SaleLineDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idProducto!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  cantidad!: number;
}

export class CreateSaleDto {
  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idCliente?: number | null;

  @IsIn(['tarjeta_simulada', 'sinpe_simulado', 'contra_entrega', 'pago_sucursal'])
  metodoPago!: 'tarjeta_simulada' | 'sinpe_simulado' | 'contra_entrega' | 'pago_sucursal';

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SaleLineDto)
  items!: SaleLineDto[];
}
