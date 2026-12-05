import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AddressEntity } from '../database/entities/address.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { CartEntity } from '../database/entities/cart.entity';
import { CartItemEntity } from '../database/entities/cart-item.entity';
import { CustomerOrderEntity } from '../database/entities/customer-order.entity';
import { DeliveryEntity } from '../database/entities/delivery.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { InventoryMovementEntity } from '../database/entities/inventory-movement.entity';
import { OrderItemEntity } from '../database/entities/order-item.entity';
import { PaymentEntity } from '../database/entities/payment.entity';
import { PrescriptionEntity } from '../database/entities/prescription.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { OrdersAdminController, PrescriptionsAdminController } from './orders-admin.controller';
import { AddressesController } from './addresses.controller';
import { AddressesService } from './addresses.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AddressEntity,
      AuditLogEntity,
      CartEntity,
      CartItemEntity,
      CustomerOrderEntity,
      DeliveryEntity,
      InventoryLotEntity,
      InventoryMovementEntity,
      OrderItemEntity,
      PaymentEntity,
      PrescriptionEntity,
      ProductEntity,
    ]),
  ],
  controllers: [OrdersController, OrdersAdminController, PrescriptionsAdminController, AddressesController],
  providers: [OrdersService, AddressesService],
  exports: [OrdersService],
})
export class OrdersModule {}
