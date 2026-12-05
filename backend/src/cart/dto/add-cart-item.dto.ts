import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class AddCartItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idProducto!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad = 1;
}
