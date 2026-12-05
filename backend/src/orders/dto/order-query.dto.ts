import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ORDER_STATUSES } from '../../database/entities/customer-order.entity';
import type { OrderStatus } from '../../database/entities/customer-order.entity';

export class OrderQueryDto {
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  estado?: OrderStatus;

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
