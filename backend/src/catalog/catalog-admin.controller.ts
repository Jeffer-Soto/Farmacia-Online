import { Body, Controller, Delete, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { CatalogService } from './catalog.service';
import { CreateCatalogLabelDto, UpdateCatalogLabelDto } from './dto/catalog-label.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Roles('Administrador', 'Dependiente')
@Controller('admin/catalog')
export class CatalogAdminController {
  constructor(private readonly catalog: CatalogService) {}

  @Post('products')
  createProduct(@Body() body: CreateProductDto) {
    return this.catalog.createProduct(body);
  }

  @Patch('products/:id')
  updateProduct(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateProductDto) {
    return this.catalog.updateProduct(id, body);
  }

  @Delete('products/:id')
  disableProduct(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.disableProduct(id);
  }

  @Post('categories')
  createCategory(@Body() body: CreateCatalogLabelDto) {
    return this.catalog.createCategory(body);
  }

  @Patch('categories/:id')
  updateCategory(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateCatalogLabelDto) {
    return this.catalog.updateCategory(id, body);
  }

  @Delete('categories/:id')
  disableCategory(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.disableCategory(id);
  }

  @Post('brands')
  createBrand(@Body() body: CreateCatalogLabelDto) {
    return this.catalog.createBrand(body);
  }

  @Patch('brands/:id')
  updateBrand(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateCatalogLabelDto) {
    return this.catalog.updateBrand(id, body);
  }

  @Delete('brands/:id')
  disableBrand(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.disableBrand(id);
  }
}
