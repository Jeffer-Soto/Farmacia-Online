import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BrandEntity } from '../database/entities/brand.entity';
import { CategoryEntity } from '../database/entities/category.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { CreateCatalogLabelDto, UpdateCatalogLabelDto } from './dto/catalog-label.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(ProductEntity) private readonly products: Repository<ProductEntity>,
    @InjectRepository(CategoryEntity) private readonly categories: Repository<CategoryEntity>,
    @InjectRepository(BrandEntity) private readonly brands: Repository<BrandEntity>,
    @InjectRepository(InventoryLotEntity) private readonly lots: Repository<InventoryLotEntity>,
  ) {}

  async listProducts(query: ProductQueryDto) {
    if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) {
      throw new BadRequestException('El precio mínimo no puede superar el precio máximo.');
    }
    const builder = this.products
      .createQueryBuilder('producto')
      .leftJoinAndSelect('producto.category', 'categoria')
      .leftJoinAndSelect('producto.brand', 'marca')
      .where('producto.estado = :active', { active: true })
      .andWhere('categoria.estado = :categoryActive', { categoryActive: true });

    if (query.query?.trim()) {
      builder.andWhere('LOWER(producto.nombre) LIKE LOWER(:search)', {
        search: `%${query.query.trim()}%`,
      });
    }
    if (query.categoryId !== undefined) {
      builder.andWhere('categoria.idCategoria = :categoryId', { categoryId: query.categoryId });
    }
    if (query.brandId !== undefined) {
      builder.andWhere('marca.idMarca = :brandId AND marca.estado = :brandActive', {
        brandId: query.brandId,
        brandActive: true,
      });
    }
    if (query.minPrice !== undefined) {
      builder.andWhere('producto.precio >= :minPrice', { minPrice: query.minPrice });
    }
    if (query.maxPrice !== undefined) {
      builder.andWhere('producto.precio <= :maxPrice', { maxPrice: query.maxPrice });
    }

    const today = this.costaRicaDate();
    if (query.available !== undefined) {
      const hasSellableStock = `EXISTS (
        SELECT 1 FROM dbo.lotes_inventario AS lote
        WHERE lote.id_producto = producto.id_producto
          AND lote.fecha_vencimiento >= :today
          AND lote.cantidad_disponible > 0
      )`;
      builder.andWhere(query.available ? hasSellableStock : `NOT ${hasSellableStock}`, { today });
    }

    const [products, total] = await builder
      .orderBy('producto.nombre', 'ASC')
      .addOrderBy('producto.idProducto', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    const stock = await this.getSellableStock(products.map((item) => item.idProducto), today);

    return {
      items: products.map((product) => this.toProductView(product, stock)),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async getProduct(idProducto: number) {
    const product = await this.products.findOne({
      where: { idProducto, estado: true, category: { estado: true } },
      relations: { category: true, brand: true },
    });
    if (!product) throw new NotFoundException('No se encontró el producto.');
    const stock = await this.getSellableStock([idProducto], this.costaRicaDate());
    return this.toProductView(product, stock);
  }

  listCategories(): Promise<CategoryEntity[]> {
    return this.categories.find({ where: { estado: true }, order: { nombre: 'ASC' } });
  }

  listBrands(): Promise<BrandEntity[]> {
    return this.brands.find({ where: { estado: true }, order: { nombre: 'ASC' } });
  }

  async createProduct(dto: CreateProductDto): Promise<ProductEntity> {
    const category = await this.categories.findOneBy({ idCategoria: dto.idCategoria, estado: true });
    if (!category) throw new NotFoundException('No se encontró la categoría.');
    const brand = dto.idMarca
      ? await this.brands.findOneBy({ idMarca: dto.idMarca, estado: true })
      : null;
    if (dto.idMarca && !brand) throw new NotFoundException('No se encontró la marca.');

    const product = this.products.create({
      category,
      brand,
      codigo: dto.codigo.trim(),
      nombre: dto.nombre.trim(),
      descripcion: dto.descripcion?.trim() ?? null,
      precio: dto.precio.toFixed(2),
      cantidadMinima: dto.cantidadMinima,
      requiereReceta: dto.requiereReceta,
      imagenUrl: dto.imagenUrl?.trim() ?? null,
      estado: true,
    });
    try {
      return await this.products.save(product);
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe un producto con ese código.');
      throw error;
    }
  }

  async updateProduct(idProducto: number, dto: UpdateProductDto): Promise<ProductEntity> {
    const changes: Partial<ProductEntity> = {};
    if (dto.idCategoria !== undefined) {
      const category = await this.categories.findOneBy({ idCategoria: dto.idCategoria, estado: true });
      if (!category) throw new NotFoundException('No se encontró la categoría.');
      changes.category = category;
    }
    if (dto.idMarca !== undefined) {
      if (dto.idMarca === null) changes.brand = null;
      else {
        const brand = await this.brands.findOneBy({ idMarca: dto.idMarca, estado: true });
        if (!brand) throw new NotFoundException('No se encontró la marca.');
        changes.brand = brand;
      }
    }
    if (dto.codigo !== undefined) changes.codigo = dto.codigo.trim();
    if (dto.nombre !== undefined) changes.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined) changes.descripcion = dto.descripcion?.trim() ?? null;
    if (dto.precio !== undefined) changes.precio = dto.precio.toFixed(2);
    if (dto.cantidadMinima !== undefined) changes.cantidadMinima = dto.cantidadMinima;
    if (dto.requiereReceta !== undefined) changes.requiereReceta = dto.requiereReceta;
    if (dto.imagenUrl !== undefined) changes.imagenUrl = dto.imagenUrl?.trim() ?? null;
    if (Object.keys(changes).length === 0) {
      throw new BadRequestException('Debe indicar al menos un campo para actualizar.');
    }

    try {
      const result = await this.products.update({ idProducto, estado: true }, changes);
      if (result.affected !== 1) throw new NotFoundException('No se encontró el producto.');
      const updated = await this.products.findOne({
        where: { idProducto, estado: true },
        relations: { category: true, brand: true },
      });
      if (!updated) throw new NotFoundException('No se encontró el producto.');
      return updated;
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe un producto con ese código.');
      throw error;
    }
  }

  async disableProduct(idProducto: number): Promise<void> {
    const result = await this.products.update({ idProducto, estado: true }, { estado: false });
    if (result.affected !== 1) throw new NotFoundException('No se encontró el producto.');
  }

  async createCategory(dto: CreateCatalogLabelDto): Promise<CategoryEntity> {
    try {
      return await this.categories.save(this.categories.create({
        nombre: dto.nombre.trim(),
        descripcion: dto.descripcion?.trim() ?? null,
        estado: true,
      }));
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe una categoría con ese nombre.');
      throw error;
    }
  }

  async updateCategory(id: number, dto: UpdateCatalogLabelDto): Promise<CategoryEntity> {
    const changes: Partial<CategoryEntity> = {};
    if (dto.nombre !== undefined) changes.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined) changes.descripcion = dto.descripcion?.trim() ?? null;
    if (dto.estado !== undefined) changes.estado = dto.estado;
    if (Object.keys(changes).length === 0) throw new BadRequestException('Debe indicar campos para actualizar.');
    try {
      const result = await this.categories.update({ idCategoria: id }, changes);
      if (result.affected !== 1) throw new NotFoundException('No se encontró la categoría.');
      return this.categories.findOneByOrFail({ idCategoria: id });
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe una categoría con ese nombre.');
      throw error;
    }
  }

  async createBrand(dto: CreateCatalogLabelDto): Promise<BrandEntity> {
    try {
      return await this.brands.save(this.brands.create({
        nombre: dto.nombre.trim(),
        descripcion: dto.descripcion?.trim() ?? null,
        estado: true,
      }));
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe una marca con ese nombre.');
      throw error;
    }
  }

  async updateBrand(id: number, dto: UpdateCatalogLabelDto): Promise<BrandEntity> {
    const changes: Partial<BrandEntity> = {};
    if (dto.nombre !== undefined) changes.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined) changes.descripcion = dto.descripcion?.trim() ?? null;
    if (dto.estado !== undefined) changes.estado = dto.estado;
    if (Object.keys(changes).length === 0) throw new BadRequestException('Debe indicar campos para actualizar.');
    try {
      const result = await this.brands.update({ idMarca: id }, changes);
      if (result.affected !== 1) throw new NotFoundException('No se encontró la marca.');
      return this.brands.findOneByOrFail({ idMarca: id });
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) throw new ConflictException('Ya existe una marca con ese nombre.');
      throw error;
    }
  }

  async disableCategory(id: number): Promise<void> {
    const result = await this.categories.update({ idCategoria: id, estado: true }, { estado: false });
    if (result.affected !== 1) throw new NotFoundException('No se encontró la categoría.');
  }

  async disableBrand(id: number): Promise<void> {
    const result = await this.brands.update({ idMarca: id, estado: true }, { estado: false });
    if (result.affected !== 1) throw new NotFoundException('No se encontró la marca.');
  }

  private async getSellableStock(ids: number[], today: string): Promise<Map<number, number>> {
    if (ids.length === 0) return new Map<number, number>();
    const rows = await this.lots
      .createQueryBuilder('lote')
      .select('producto.idProducto', 'idProducto')
      .addSelect('SUM(lote.cantidadDisponible)', 'cantidad')
      .innerJoin('lote.product', 'producto')
      .where('producto.idProducto IN (:...ids)', { ids })
      .andWhere('lote.fechaVencimiento >= :today', { today })
      .andWhere('lote.cantidadDisponible > 0')
      .groupBy('producto.idProducto')
      .getRawMany<{ idProducto: number | string; cantidad: number | string }>();
    return new Map(rows.map((row) => [Number(row.idProducto), Number(row.cantidad)]));
  }

  private toProductView(product: ProductEntity, stock: Map<number, number>) {
    return {
      idProducto: product.idProducto,
      codigo: product.codigo,
      nombre: product.nombre,
      descripcion: product.descripcion,
      precio: product.precio,
      requiereReceta: product.requiereReceta,
      imagenUrl: product.imagenUrl,
      categoria: { id: product.category.idCategoria, nombre: product.category.nombre },
      marca: product.brand?.estado
        ? { id: product.brand.idMarca, nombre: product.brand.nombre }
        : null,
      disponible: (stock.get(product.idProducto) ?? 0) > 0,
    };
  }

  private costaRicaDate(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date());
  }

  private isDuplicateKey(error: unknown): boolean {
    let current: unknown = error;
    const visited = new Set<object>();
    while (current && typeof current === 'object' && !visited.has(current)) {
      visited.add(current);
      const candidate = current as { number?: number; driverError?: { number?: number }; cause?: unknown };
      const sqlNumber = candidate.driverError?.number ?? candidate.number;
      if (sqlNumber === 2601 || sqlNumber === 2627) return true;
      current = candidate.cause;
    }
    return false;
  }
}
