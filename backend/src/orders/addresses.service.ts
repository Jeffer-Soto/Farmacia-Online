import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AddressEntity } from '../database/entities/address.entity';
import { UserEntity } from '../database/entities/user.entity';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Injectable()
export class AddressesService {
  constructor(@InjectRepository(AddressEntity) private readonly addresses: Repository<AddressEntity>) {}

  async list(customerId: number) {
    return this.addresses.find({
      where: { user: { idUsuario: customerId }, estado: true },
      order: { idDireccion: 'DESC' },
    });
  }

  async create(customerId: number, dto: CreateAddressDto) {
    return this.addresses.save(this.addresses.create({
      provincia: dto.provincia.trim(),
      canton: dto.canton.trim(),
      distrito: dto.distrito.trim(),
      direccionExacta: dto.direccionExacta.trim(),
      user: Object.assign(new UserEntity(), { idUsuario: customerId }),
      codigoPostal: dto.codigoPostal?.trim() || null,
      referencia: dto.referencia?.trim() || null,
      estado: true,
    }));
  }

  async update(customerId: number, addressId: number, dto: UpdateAddressDto) {
    const address = await this.addresses.findOne({
      where: { idDireccion: addressId, user: { idUsuario: customerId }, estado: true },
    });
    if (!address) throw new NotFoundException('No se encontró la dirección.');
    Object.assign(address, dto);
    if (dto.codigoPostal !== undefined) address.codigoPostal = dto.codigoPostal?.trim() || null;
    if (dto.referencia !== undefined) address.referencia = dto.referencia?.trim() || null;
    return this.addresses.save(address);
  }

  async remove(customerId: number, addressId: number): Promise<void> {
    const result = await this.addresses.update(
      { idDireccion: addressId, user: { idUsuario: customerId }, estado: true },
      { estado: false },
    );
    if (result.affected !== 1) throw new NotFoundException('No se encontró la dirección.');
  }
}
