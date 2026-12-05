import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { PublicUser } from '../auth/public-user';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartService } from './cart.service';

@Controller('cart')
@Roles('Cliente')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  getCart(@CurrentUser() user: PublicUser) {
    return this.cart.getCart(user.idUsuario);
  }

  @Post('items')
  addItem(@CurrentUser() user: PublicUser, @Body() body: AddCartItemDto) {
    return this.cart.addItem(user.idUsuario, body);
  }

  @Patch('items/:id')
  updateItem(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCartItemDto,
  ) {
    return this.cart.updateItem(user.idUsuario, id, body);
  }

  @Delete('items/:id')
  removeItem(@CurrentUser() user: PublicUser, @Param('id', ParseIntPipe) id: number) {
    return this.cart.removeItem(user.idUsuario, id);
  }
}
