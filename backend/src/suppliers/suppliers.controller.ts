import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { PublicUser } from '../auth/public-user';
import { AssociateProductDto } from './dto/associate-product.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { SupplierQueryDto } from './dto/supplier-query.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { SuppliersService } from './suppliers.service';

@Controller('admin/suppliers')
@Roles('Administrador', 'Dependiente')
export class SuppliersController {
  constructor(private readonly suppliers: SuppliersService) {}

  @Get()
  list(@Query() query: SupplierQueryDto) { return this.suppliers.list(query); }

  @Post()
  create(@Body() body: CreateSupplierDto, @CurrentUser() actor: PublicUser) {
    return this.suppliers.create(body, actor.idUsuario);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateSupplierDto, @CurrentUser() actor: PublicUser) {
    return this.suppliers.update(id, body, actor.idUsuario);
  }

  @Delete(':id')
  disable(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: PublicUser) {
    return this.suppliers.disable(id, actor.idUsuario);
  }

  @Get(':id/products')
  listProducts(@Param('id', ParseIntPipe) id: number) { return this.suppliers.listProducts(id); }

  @Put(':id/products/:productId')
  associate(
    @Param('id', ParseIntPipe) id: number,
    @Param('productId', ParseIntPipe) productId: number,
    @Body() body: AssociateProductDto,
    @CurrentUser() actor: PublicUser,
  ) { return this.suppliers.associateProduct(id, productId, body, actor.idUsuario); }

  @Delete(':id/products/:productId')
  removeProduct(
    @Param('id', ParseIntPipe) id: number,
    @Param('productId', ParseIntPipe) productId: number,
    @CurrentUser() actor: PublicUser,
  ) { return this.suppliers.removeProduct(id, productId, actor.idUsuario); }
}
