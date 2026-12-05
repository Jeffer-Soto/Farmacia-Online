import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { PublicUser } from '../auth/public-user';
import { CancelSaleDto } from './dto/cancel-sale.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesQueryDto } from './dto/sales-query.dto';
import { SalesService } from './sales.service';

@Controller('admin/sales')
@Roles('Administrador', 'Dependiente')
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  @Get()
  list(@Query() query: SalesQueryDto) {
    return this.sales.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.sales.get(id);
  }

  @Post()
  create(@Body() body: CreateSaleDto, @CurrentUser() actor: PublicUser) {
    return this.sales.create(body, actor.idUsuario);
  }

  @Post(':id/cancel')
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CancelSaleDto,
    @CurrentUser() actor: PublicUser,
  ) {
    return this.sales.cancel(id, actor.idUsuario, body);
  }
}
