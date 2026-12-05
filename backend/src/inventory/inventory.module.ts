import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { InventoryMovementEntity } from '../database/entities/inventory-movement.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      InventoryLotEntity,
      InventoryMovementEntity,
      ProductEntity,
      AuditLogEntity,
    ]),
  ],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
