import { Type } from 'class-transformer';
import { IsIn, IsInt, IsString, MaxLength, Min, ValidateIf } from 'class-validator';

export class CheckoutDto {
  @IsIn(['tarjeta_simulada', 'sinpe_simulado', 'contra_entrega', 'pago_sucursal'])
  metodoPago!: 'tarjeta_simulada' | 'sinpe_simulado' | 'contra_entrega' | 'pago_sucursal';

  @IsIn(['retiro_sucursal', 'envio_domicilio'])
  metodoEntrega!: 'retiro_sucursal' | 'envio_domicilio';

  @ValidateIf((order: CheckoutDto) => order.metodoEntrega === 'envio_domicilio')
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idDireccion?: number;

  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(500)
  observaciones?: string | null;
}
