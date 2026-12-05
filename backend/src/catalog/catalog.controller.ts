import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { CatalogService } from './catalog.service';
import { ProductQueryDto } from './dto/product-query.dto';

@Public()
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('products')
  listProducts(@Query() query: ProductQueryDto) {
    return this.catalog.listProducts(query);
  }

  @Get('products/:id')
  getProduct(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.getProduct(id);
  }

  @Get('categories')
  listCategories() {
    return this.catalog.listCategories();
  }

  @Get('brands')
  listBrands() {
    return this.catalog.listBrands();
  }
}
