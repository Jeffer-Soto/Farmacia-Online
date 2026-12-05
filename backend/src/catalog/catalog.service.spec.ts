import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { BrandEntity } from '../database/entities/brand.entity';
import { CategoryEntity } from '../database/entities/category.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { CatalogService } from './catalog.service';
import { ProductQueryDto } from './dto/product-query.dto';

describe('CatalogService', () => {
  const builder = {
    leftJoinAndSelect: jest.fn(),
    where: jest.fn(),
    andWhere: jest.fn(),
    orderBy: jest.fn(),
    addOrderBy: jest.fn(),
    skip: jest.fn(),
    take: jest.fn(),
    getManyAndCount: jest.fn(),
  };
  let service: CatalogService;

  beforeEach(() => {
    for (const method of Object.values(builder)) method.mockReset().mockReturnValue(builder);
    builder.getManyAndCount.mockResolvedValue([[], 0]);
    const products = { createQueryBuilder: jest.fn().mockReturnValue(builder) } as unknown as Repository<ProductEntity>;
    const categories = {} as Repository<CategoryEntity>;
    const brands = {} as Repository<BrandEntity>;
    const lots = {} as Repository<InventoryLotEntity>;
    service = new CatalogService(products, categories, brands, lots);
  });

  it('returns a paginated empty catalog when there are no published products', async () => {
    await expect(service.listProducts({ page: 2, limit: 10 } as ProductQueryDto)).resolves.toEqual({
      items: [],
      page: 2,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
    expect(builder.skip).toHaveBeenCalledWith(10);
  });

  it('rejects an inverted price range before querying the database', async () => {
    await expect(
      service.listProducts({ page: 1, limit: 10, minPrice: 20, maxPrice: 10 } as ProductQueryDto),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(builder.getManyAndCount).not.toHaveBeenCalled();
  });
});
