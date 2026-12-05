import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { PublicUser } from '../auth/public-user';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';
import { AdminUserQueryDto, CreateManagedUserDto } from './dto/admin-user-query.dto';
import { UpdateManagedUserDto } from './dto/update-managed-user.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { RegisterCustomerDto } from './dto/register-customer.dto';
import { ChangeOwnPasswordDto } from './dto/change-own-password.dto';
import { ConfirmOwnPasswordDto } from './dto/confirm-own-password.dto';

@Controller('users/me')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  getProfile(@CurrentUser() user: PublicUser): Promise<PublicUser> {
    return this.usersService.findPublicById(user.idUsuario);
  }

  @Patch()
  updateProfile(
    @CurrentUser() user: PublicUser,
    @Body() body: UpdateProfileDto,
  ): Promise<PublicUser> {
    return this.usersService.updateProfile(user.idUsuario, body);
  }

  @Patch('password')
  changePassword(@CurrentUser() user: PublicUser, @Body() body: ChangeOwnPasswordDto): Promise<void> {
    return this.usersService.changeOwnPassword(user, body);
  }

  @Patch('deactivate')
  @Roles('Cliente')
  deactivate(@CurrentUser() user: PublicUser, @Body() body: ConfirmOwnPasswordDto): Promise<void> {
    return this.usersService.deactivateOwnAccount(user, body.password);
  }

  @Delete()
  @Roles('Cliente')
  deleteAccount(@CurrentUser() user: PublicUser, @Body() body: ConfirmOwnPasswordDto): Promise<void> {
    return this.usersService.deleteOwnAccount(user, body.password);
  }
}

@Controller('admin/users')
@Roles('Administrador', 'Dependiente')
export class AdminUsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list(@Query() query: AdminUserQueryDto) {
    return this.usersService.listManaged(query);
  }

  @Post()
  @Roles('Administrador')
  create(@CurrentUser() actor: PublicUser, @Body() body: CreateManagedUserDto) {
    return this.usersService.createManaged(body, actor.idUsuario);
  }

  @Patch(':id')
  @Roles('Administrador')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: PublicUser,
    @Body() body: UpdateManagedUserDto,
  ) {
    return this.usersService.updateManaged(id, actor.idUsuario, body);
  }
}

@Controller('admin/customers')
@Roles('Administrador', 'Dependiente', 'Farmaceutico')
export class AdminCustomersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list(@Query() query: AdminUserQueryDto) {
    return this.usersService.listManaged(query, true);
  }

  @Post()
  create(@CurrentUser() actor: PublicUser, @Body() body: RegisterCustomerDto) {
    return this.usersService.createManagedCustomer(body, actor.idUsuario);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: PublicUser,
    @Body() body: UpdateCustomerDto,
  ) {
    return this.usersService.updateManaged(id, actor.idUsuario, body, 'Cliente');
  }
}
