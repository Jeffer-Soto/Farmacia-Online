import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { RoleEntity } from './database/entities/role.entity';
import { UserEntity } from './database/entities/user.entity';
import { AuthSessionEntity } from './database/entities/auth-session.entity';
import { AuditLogEntity } from './database/entities/audit-log.entity';
import { BrandEntity } from './database/entities/brand.entity';
import { CategoryEntity } from './database/entities/category.entity';
import { InventoryLotEntity } from './database/entities/inventory-lot.entity';
import { InventoryMovementEntity } from './database/entities/inventory-movement.entity';
import { AddressEntity } from './database/entities/address.entity';
import { CartEntity } from './database/entities/cart.entity';
import { CartItemEntity } from './database/entities/cart-item.entity';
import { CustomerOrderEntity } from './database/entities/customer-order.entity';
import { DeliveryEntity } from './database/entities/delivery.entity';
import { LoginEventEntity } from './database/entities/login-event.entity';
import { OrderItemEntity } from './database/entities/order-item.entity';
import { PaymentEntity } from './database/entities/payment.entity';
import { PrescriptionEntity } from './database/entities/prescription.entity';
import { SupplierEntity } from './database/entities/supplier.entity';
import { ProductSupplierEntity } from './database/entities/product-supplier.entity';
import { SaleEntity } from './database/entities/sale.entity';
import { SaleItemEntity } from './database/entities/sale-item.entity';
import { ProductEntity } from './database/entities/product.entity';
import { UsersModule } from './users/users.module';
import { AppService } from './app.service';
import { validateEnvironment } from './config/validate-environment';
import { CatalogModule } from './catalog/catalog.module';
import { InventoryModule } from './inventory/inventory.module';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { ReportsModule } from './reports/reports.module';
import { SalesModule } from './sales/sales.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mssql' as const,
        host: config.getOrThrow<string>('DB_HOST'),
        port: Number(config.getOrThrow<string>('DB_PORT')),
        username: config.getOrThrow<string>('DB_USERNAME'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        database: config.getOrThrow<string>('DB_NAME'),
        schema: 'dbo',
        entities: [
          RoleEntity,
          UserEntity,
          AuthSessionEntity,
          LoginEventEntity,
          CategoryEntity,
          BrandEntity,
          ProductEntity,
          InventoryLotEntity,
          InventoryMovementEntity,
          AuditLogEntity,
          AddressEntity,
          CartEntity,
          CartItemEntity,
          CustomerOrderEntity,
          DeliveryEntity,
          OrderItemEntity,
          PaymentEntity,
          PrescriptionEntity,
          SupplierEntity,
          ProductSupplierEntity,
          SaleEntity,
          SaleItemEntity,
        ],
        migrations: [__dirname + '/database/migrations/*{.js,.ts}'],
        migrationsRun: false,
        synchronize: false,
        logging: false,
        options: {
          encrypt: config.get<string>('DB_ENCRYPT', 'true') === 'true',
          trustServerCertificate:
            config.get<string>('DB_TRUST_SERVER_CERTIFICATE', 'false') === 'true',
        },
        pool: { min: 0, max: 10 },
        connectionTimeout: 30_000,
        requestTimeout: 30_000,
      }),
    }),
    UsersModule,
    AuthModule,
    CatalogModule,
    InventoryModule,
    CartModule,
    OrdersModule,
    SuppliersModule,
    ReportsModule,
    SalesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
