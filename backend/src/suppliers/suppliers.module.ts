import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { ProductSupplierEntity } from '../database/entities/product-supplier.entity';
import { SupplierEntity } from '../database/entities/supplier.entity';
import { SuppliersController } from './suppliers.controller';
import { SuppliersService } from './suppliers.service';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLogEntity, ProductEntity, ProductSupplierEntity, SupplierEntity])],
  controllers: [SuppliersController],
  providers: [SuppliersService],
})
export class SuppliersModule {}
