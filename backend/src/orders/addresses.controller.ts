import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { PublicUser } from '../auth/public-user';
import { AddressesService } from './addresses.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Controller('addresses')
@Roles('Cliente')
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}

  @Get()
  list(@CurrentUser() user: PublicUser) {
    return this.addresses.list(user.idUsuario);
  }

  @Post()
  create(@CurrentUser() user: PublicUser, @Body() body: CreateAddressDto) {
    return this.addresses.create(user.idUsuario, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: PublicUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateAddressDto,
  ) {
    return this.addresses.update(user.idUsuario, id, body);
  }

  @Delete(':id')
  remove(@CurrentUser() user: PublicUser, @Param('id', ParseIntPipe) id: number) {
    return this.addresses.remove(user.idUsuario, id);
  }
}
