import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { ProductSupplierEntity } from '../database/entities/product-supplier.entity';
import { SupplierEntity } from '../database/entities/supplier.entity';
import { UserEntity } from '../database/entities/user.entity';
import { AssociateProductDto } from './dto/associate-product.dto';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { SupplierQueryDto } from './dto/supplier-query.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(SupplierEntity)
    private readonly suppliers: Repository<SupplierEntity>,
    @InjectRepository(ProductSupplierEntity)
    private readonly productSuppliers: Repository<ProductSupplierEntity>,
  ) {}

  async list(query: SupplierQueryDto) {
    const builder = this.suppliers.createQueryBuilder('proveedor');
    builder.where('proveedor.estado = :active', {
      active: query.estado ?? true,
    });
    if (query.query?.trim()) {
      builder.andWhere(
        '(LOWER(proveedor.nombre) LIKE LOWER(:search) OR LOWER(proveedor.correo) LIKE LOWER(:search) OR LOWER(proveedor.contacto) LIKE LOWER(:search))',
        { search: `%${query.query.trim()}%` },
      );
    }
    const [rows, total] = await builder
      .orderBy('proveedor.nombre', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return {
      items: rows.map((supplier) => this.view(supplier)),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async create(dto: CreateSupplierDto, actorId: number) {
    const supplier = await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(SupplierEntity);
      const saved = await repository.save(
        repository.create({
          nombre: dto.nombre.trim(),
          correo: dto.correo?.trim().toLowerCase() || null,
          telefono: dto.telefono?.trim() || null,
          contacto: dto.contacto?.trim() || null,
          estado: true,
        }),
      );
      await this.audit(
        manager,
        actorId,
        'PROVEEDOR_CREADO',
        'proveedores',
        saved.idProveedor,
        { nombre: saved.nombre },
      );
      return saved;
    });
    return this.view(supplier);
  }

  async update(id: number, dto: UpdateSupplierDto, actorId: number) {
    const supplier = await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(SupplierEntity);
      const row = await repository.findOneBy({ idProveedor: id });
      if (!row) throw new NotFoundException('No se encontró el proveedor.');
      const previous = this.view(row);
      if (dto.nombre !== undefined) row.nombre = dto.nombre.trim();
      if (dto.correo !== undefined)
        row.correo = dto.correo?.trim().toLowerCase() || null;
      if (dto.telefono !== undefined)
        row.telefono = dto.telefono?.trim() || null;
      if (dto.contacto !== undefined)
        row.contacto = dto.contacto?.trim() || null;
      if (dto.estado !== undefined) row.estado = dto.estado;
      await repository.save(row);
      await this.audit(
        manager,
        actorId,
        'PROVEEDOR_ACTUALIZADO',
        'proveedores',
        id,
        {
          anterior: previous,
          cambios: {
            nombre: dto.nombre,
            correo: dto.correo,
            telefono: dto.telefono,
            contacto: dto.contacto,
            estado: dto.estado,
          },
        },
      );
      return row;
    });
    return this.view(supplier);
  }

  async disable(id: number, actorId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(SupplierEntity);
      const result = await repository.update(
        { idProveedor: id, estado: true },
        { estado: false },
      );
      if (result.affected !== 1)
        throw new NotFoundException('No se encontró un proveedor activo.');
      await this.audit(
        manager,
        actorId,
        'PROVEEDOR_DESACTIVADO',
        'proveedores',
        id,
        {},
      );
    });
  }

  async listProducts(supplierId: number) {
    const supplier = await this.suppliers.findOneBy({
      idProveedor: supplierId,
    });
    if (!supplier) throw new NotFoundException('No se encontró el proveedor.');
    const rows = await this.productSuppliers.find({
      where: { supplierId },
      relations: { product: { category: true, brand: true } },
      order: { productId: 'ASC' },
    });
    return rows.map((row) => ({
      idProducto: row.product.idProducto,
      codigo: row.product.codigo,
      nombre: row.product.nombre,
      categoria: row.product.category.nombre,
      marca: row.product.brand?.nombre ?? null,
      codigoProveedor: row.codigoProveedor,
      estado: row.product.estado,
    }));
  }

  async associateProduct(
    supplierId: number,
    productId: number,
    dto: AssociateProductDto,
    actorId: number,
  ) {
    const association = await this.dataSource.transaction(async (manager) => {
      const suppliers = manager.getRepository(SupplierEntity);
      const products = manager.getRepository(ProductEntity);
      const links = manager.getRepository(ProductSupplierEntity);
      const supplier = await suppliers.findOneBy({
        idProveedor: supplierId,
        estado: true,
      });
      if (!supplier)
        throw new NotFoundException('No se encontró un proveedor activo.');
      const product = await products.findOneBy({
        idProducto: productId,
        estado: true,
      });
      if (!product)
        throw new NotFoundException('No se encontró un producto activo.');
      const existing = await links.findOneBy({ supplierId, productId });
      if (existing)
        throw new ConflictException(
          'El producto ya está asociado con este proveedor.',
        );
      const codigoProveedor = dto.codigoProveedor?.trim() || null;
      try {
        await links.insert({
          supplierId,
          productId,
          codigoProveedor,
        });
      } catch (error: unknown) {
        if (this.isDuplicateKey(error))
          throw new ConflictException(
            'El producto ya está asociado con este proveedor.',
          );
        throw error;
      }
      await this.audit(
        manager,
        actorId,
        'PRODUCTO_ASOCIADO_PROVEEDOR',
        'producto_proveedor',
        productId,
        { idProveedor: supplierId },
      );
      return { supplierId, productId, codigoProveedor };
    });
    return {
      idProveedor: association.supplierId,
      idProducto: association.productId,
      codigoProveedor: association.codigoProveedor,
    };
  }

  async removeProduct(
    supplierId: number,
    productId: number,
    actorId: number,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const links = manager.getRepository(ProductSupplierEntity);
      const result = await links.delete({ supplierId, productId });
      if (result.affected !== 1)
        throw new NotFoundException(
          'No se encontró la asociación de producto.',
        );
      await this.audit(
        manager,
        actorId,
        'PRODUCTO_DESASOCIADO_PROVEEDOR',
        'producto_proveedor',
        productId,
        { idProveedor: supplierId },
      );
    });
  }

  private async audit(
    manager: import('typeorm').EntityManager,
    actorId: number,
    action: string,
    entity: string,
    id: number,
    detail: object,
  ) {
    const repository = manager.getRepository(AuditLogEntity);
    await repository.save(
      repository.create({
        actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
        accion: action,
        entidad: entity,
        idRegistro: id,
        detalles: JSON.stringify(detail),
      }),
    );
  }

  private view(supplier: SupplierEntity) {
    return {
      idProveedor: supplier.idProveedor,
      nombre: supplier.nombre,
      correo: supplier.correo,
      telefono: supplier.telefono,
      contacto: supplier.contacto,
      estado: supplier.estado,
      fechaRegistro: supplier.fechaRegistro,
    };
  }

  private isDuplicateKey(error: unknown): boolean {
    let current: unknown = error;
    const visited = new Set<object>();
    while (current && typeof current === 'object' && !visited.has(current)) {
      visited.add(current);
      const candidate = current as {
        number?: number;
        driverError?: { number?: number };
        cause?: unknown;
      };
      const code = candidate.driverError?.number ?? candidate.number;
      if (code === 2601 || code === 2627) return true;
      current = candidate.cause;
    }
    return false;
  }
}
