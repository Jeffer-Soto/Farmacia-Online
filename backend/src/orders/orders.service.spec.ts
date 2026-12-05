import { BadRequestException } from '@nestjs/common';
import type { DataSource, EntityManager, Repository } from 'typeorm';
import { CustomerOrderEntity } from '../database/entities/customer-order.entity';
import { PrescriptionEntity } from '../database/entities/prescription.entity';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  it('rejects checkout when the customer has no active cart', async () => {
    const cartRepository = { findOne: jest.fn().mockResolvedValue(null) };
    const manager = { getRepository: jest.fn(() => cartRepository) };
    const dataSource = {
      transaction: jest.fn((work: (transactionManager: EntityManager) => unknown) => work(manager as unknown as EntityManager)),
    } as unknown as DataSource;
    const orders = {} as Repository<CustomerOrderEntity>;
    const prescriptions = {} as Repository<PrescriptionEntity>;
    const service = new OrdersService(dataSource, orders, prescriptions);

    await expect(
      service.checkout(18, {
        metodoPago: 'tarjeta_simulada',
        metodoEntrega: 'retiro_sucursal',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(cartRepository.findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: { user: { idUsuario: 18 }, estado: 'activo' } }),
    );
  });
});
