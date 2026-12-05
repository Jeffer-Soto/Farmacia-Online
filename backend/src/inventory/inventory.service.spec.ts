import { Repository } from 'typeorm';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { InventoryService } from './inventory.service';

describe('InventoryService', () => {
  it('maps SQL aggregate values to numeric stock alert values', async () => {
    const builder = {
      leftJoin: jest.fn(),
      select: jest.fn(),
      addSelect: jest.fn(),
      where: jest.fn(),
      setParameter: jest.fn(),
      groupBy: jest.fn(),
      addGroupBy: jest.fn(),
      having: jest.fn(),
      orderBy: jest.fn(),
      getRawMany: jest.fn().mockResolvedValue([
        {
          idProducto: '21',
          producto: 'Vitamina C',
          cantidadMinima: '8',
          cantidadVendible: '3',
          cantidadVencida: '2',
        },
      ]),
    };
    for (const method of Object.values(builder)) {
      if (method !== builder.getRawMany) method.mockReturnValue(builder);
    }
    const products = { createQueryBuilder: jest.fn().mockReturnValue(builder) } as unknown as Repository<ProductEntity>;
    const lots = {} as Repository<InventoryLotEntity>;
    const service = new InventoryService({} as never, lots, products);

    await expect(service.getStockAlerts()).resolves.toEqual([
      {
        idProducto: 21,
        producto: 'Vitamina C',
        cantidadMinima: 8,
        cantidadVendible: 3,
        cantidadVencida: 2,
      },
    ]);
  });
});
