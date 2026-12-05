import { BadRequestException } from '@nestjs/common';
import type { DataSource, Repository } from 'typeorm';
import { SaleEntity } from '../database/entities/sale.entity';
import { SalesService } from './sales.service';

describe('SalesService', () => {
  const service = new SalesService(
    {} as DataSource,
    {} as Repository<SaleEntity>,
  );

  it('rejects duplicate product lines before opening a transaction', async () => {
    await expect(service.create({
      metodoPago: 'tarjeta_simulada',
      items: [
        { idProducto: 12, cantidad: 1 },
        { idProducto: 12, cantidad: 2 },
      ],
    }, 4)).rejects.toThrow('Consolide las cantidades de productos repetidos.');
  });

  it('rejects an inverted sales date range before querying SQL Server', async () => {
    await expect(service.list({
      desde: '2026-12-10',
      hasta: '2026-12-09',
      page: 1,
      limit: 25,
    })).rejects.toBeInstanceOf(BadRequestException);
  });
});
