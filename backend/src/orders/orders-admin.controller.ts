import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { PublicUser } from '../auth/public-user';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { ReviewPrescriptionDto } from './dto/review-prescription.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

@Controller('admin/orders')
@Roles('Administrador', 'Dependiente')
export class OrdersAdminController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@Query() query: OrderQueryDto) {
    return this.orders.listStaffOrders(query);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderStatusDto,
  ) {
    return this.orders.updateStatus(user.idUsuario, id, body);
  }

  @Post(':id/cancel')
  cancel(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CancelOrderDto,
  ) {
    return this.orders.cancelStaffOrder(user.idUsuario, id, body);
  }
}

@Controller('admin/orders')
@Roles('Farmaceutico')
export class PrescriptionsAdminController {
  constructor(private readonly orders: OrdersService) {}

  @Get('prescriptions/pending')
  listPending() {
    return this.orders.listPendingPrescriptions();
  }

  @Patch(':orderId/prescriptions/:prescriptionId/review')
  review(
    @CurrentUser() user: PublicUser,
    @Param('orderId', ParseIntPipe) orderId: number,
    @Param('prescriptionId', ParseIntPipe) prescriptionId: number,
    @Body() body: ReviewPrescriptionDto,
  ) {
    return this.orders.reviewPrescription(user.idUsuario, orderId, prescriptionId, body);
  }
}
