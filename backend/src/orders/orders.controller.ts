import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { PublicUser } from '../auth/public-user';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CheckoutDto } from './dto/checkout.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { UploadPrescriptionDto } from './dto/upload-prescription.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
@Roles('Cliente')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('checkout')
  checkout(@CurrentUser() user: PublicUser, @Body() body: CheckoutDto) {
    return this.orders.checkout(user.idUsuario, body);
  }

  @Get('mine')
  listMine(@CurrentUser() user: PublicUser, @Query() query: OrderQueryDto) {
    return this.orders.listCustomerOrders(user.idUsuario, query);
  }

  @Get(':id')
  getMine(@CurrentUser() user: PublicUser, @Param('id', ParseIntPipe) id: number) {
    return this.orders.getCustomerOrder(user.idUsuario, id);
  }

  @Post(':id/cancel')
  cancelMine(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CancelOrderDto,
  ) {
    return this.orders.cancelCustomerOrder(user.idUsuario, id, body);
  }

  @Post(':id/prescriptions')
  uploadPrescription(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UploadPrescriptionDto,
  ) {
    return this.orders.uploadPrescription(user.idUsuario, id, body);
  }
}
