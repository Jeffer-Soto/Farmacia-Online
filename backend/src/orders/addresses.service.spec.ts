import { NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { AddressEntity } from '../database/entities/address.entity';
import { AddressesService } from './addresses.service';

describe('AddressesService', () => {
  it('does not update an address owned by another customer', async () => {
    const findOne = jest.fn().mockResolvedValue(null);
    const repository = { findOne } as unknown as Repository<AddressEntity>;
    const service = new AddressesService(repository);

    await expect(service.update(18, 40, { distrito: 'Centro' })).rejects.toBeInstanceOf(NotFoundException);
    expect(findOne).toHaveBeenCalledWith({
      where: { idDireccion: 40, user: { idUsuario: 18 }, estado: true },
    });
  });
});
