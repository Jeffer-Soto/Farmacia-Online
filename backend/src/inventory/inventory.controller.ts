import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { PublicUser } from '../auth/public-user';
import { CreateAdjustmentDto } from './dto/create-adjustment.dto';
import { CreateLotDto } from './dto/create-lot.dto';
import { InventoryQueryDto } from './dto/inventory-query.dto';
import { InventoryService } from './inventory.service';

@Roles('Administrador', 'Dependiente')
@Controller('admin/inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('lots')
  listLots(@Query() query: InventoryQueryDto) {
    return this.inventory.listLots(query);
  }

  @Get('alerts')
  stockAlerts() {
    return this.inventory.getStockAlerts();
  }

  @Post('lots')
  createLot(@Body() body: CreateLotDto, @CurrentUser() user: PublicUser) {
    return this.inventory.createLot(body, user.idUsuario);
  }

  @Post('adjustments')
  adjustInventory(@Body() body: CreateAdjustmentDto, @CurrentUser() user: PublicUser) {
    return this.inventory.createAdjustment(body, user.idUsuario);
  }
}
