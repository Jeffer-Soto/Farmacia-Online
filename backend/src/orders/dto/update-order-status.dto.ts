import { IsIn } from 'class-validator';
import { ORDER_STATUSES } from '../../database/entities/customer-order.entity';
import type { OrderStatus } from '../../database/entities/customer-order.entity';

export class UpdateOrderStatusDto {
  @IsIn(ORDER_STATUSES)
  estado!: OrderStatus;
}
