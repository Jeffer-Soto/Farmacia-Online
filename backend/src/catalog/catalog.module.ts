import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BrandEntity } from '../database/entities/brand.entity';
import { CategoryEntity } from '../database/entities/category.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { CatalogAdminController } from './catalog-admin.controller';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';

@Module({
  imports: [TypeOrmModule.forFeature([ProductEntity, CategoryEntity, BrandEntity, InventoryLotEntity])],
  controllers: [CatalogController, CatalogAdminController],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
