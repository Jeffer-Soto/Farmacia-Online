import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { InventoryMovementEntity } from '../database/entities/inventory-movement.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { UserEntity } from '../database/entities/user.entity';
import { CreateAdjustmentDto } from './dto/create-adjustment.dto';
import { CreateLotDto } from './dto/create-lot.dto';

export interface LotQuery {
  idProducto?: number;
  page: number;
  limit: number;
}

@Injectable()
export class InventoryService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(InventoryLotEntity)
    private readonly lots: Repository<InventoryLotEntity>,
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
  ) {}

  async listLots(query: LotQuery) {
    const builder = this.lots
      .createQueryBuilder('lote')
      .innerJoinAndSelect('lote.product', 'producto');
    if (query.idProducto !== undefined) {
      builder.andWhere('producto.idProducto = :productId', { productId: query.idProducto });
    }
    const [items, total] = await builder
      .orderBy('lote.fechaVencimiento', 'ASC')
      .addOrderBy('lote.idLote', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return {
      items: items.map((lot) => ({
        idLote: lot.idLote,
        idProducto: lot.product.idProducto,
        producto: lot.product.nombre,
        numeroLote: lot.numeroLote,
        fechaVencimiento: lot.fechaVencimiento,
        cantidadInicial: lot.cantidadInicial,
        cantidadDisponible: lot.cantidadDisponible,
      })),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async getStockAlerts() {
    const today = this.costaRicaDate();
    return this.products
      .createQueryBuilder('producto')
      .leftJoin('producto.lots', 'lote')
      .select('producto.idProducto', 'idProducto')
      .addSelect('producto.nombre', 'producto')
      .addSelect('producto.cantidadMinima', 'cantidadMinima')
      .addSelect(
        'COALESCE(SUM(CASE WHEN lote.fechaVencimiento >= :today THEN lote.cantidadDisponible ELSE 0 END), 0)',
        'cantidadVendible',
      )
      .addSelect(
        'COALESCE(SUM(CASE WHEN lote.fechaVencimiento < :today THEN lote.cantidadDisponible ELSE 0 END), 0)',
        'cantidadVencida',
      )
      .where('producto.estado = :active', { active: true })
      .setParameter('today', today)
      .groupBy('producto.idProducto')
      .addGroupBy('producto.nombre')
      .addGroupBy('producto.cantidadMinima')
      .having(
        'COALESCE(SUM(CASE WHEN lote.fechaVencimiento >= :today THEN lote.cantidadDisponible ELSE 0 END), 0) <= producto.cantidadMinima',
      )
      .orderBy('producto.nombre', 'ASC')
      .getRawMany<{
        idProducto: number | string;
        producto: string;
        cantidadMinima: number | string;
        cantidadVendible: number | string;
        cantidadVencida: number | string;
      }>()
      .then((rows) =>
        rows.map((row) => ({
          idProducto: Number(row.idProducto),
          producto: row.producto,
          cantidadMinima: Number(row.cantidadMinima),
          cantidadVendible: Number(row.cantidadVendible),
          cantidadVencida: Number(row.cantidadVencida),
        })),
      );
  }

  async createLot(dto: CreateLotDto, actorId: number) {
    try {
      const idLote = await this.dataSource.transaction(async (manager) => {
        const products = manager.getRepository(ProductEntity);
        const lots = manager.getRepository(InventoryLotEntity);
        const movements = manager.getRepository(InventoryMovementEntity);
        const audit = manager.getRepository(AuditLogEntity);
        const product = await products.findOneBy({ idProducto: dto.idProducto, estado: true });
        if (!product) throw new NotFoundException('No se encontró el producto.');

        const lot = await lots.save(
          lots.create({
            product,
            numeroLote: dto.numeroLote.trim(),
            fechaVencimiento: dto.fechaVencimiento,
            cantidadInicial: dto.cantidadInicial,
            cantidadDisponible: 0,
          }),
        );
        await movements.save(
          movements.create({
            lot,
            actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
            orderItemId: null,
            saleItemId: null,
            quantityDelta: dto.cantidadInicial,
            reason: 'recepcion',
          }),
        );
        await audit.save(
          audit.create({
            actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
            accion: 'LOTE_RECIBIDO',
            entidad: 'lotes_inventario',
            idRegistro: lot.idLote,
            detalles: JSON.stringify({ idProducto: product.idProducto, cantidad: dto.cantidadInicial }),
          }),
        );
        return lot.idLote;
      });
      return this.getLot(idLote);
    } catch (error: unknown) {
      this.mapInventoryError(error);
    }
  }

  async createAdjustment(dto: CreateAdjustmentDto, actorId: number) {
    try {
      const idMovement = await this.dataSource.transaction(async (manager) => {
        const lots = manager.getRepository(InventoryLotEntity);
        const movements = manager.getRepository(InventoryMovementEntity);
        const audit = manager.getRepository(AuditLogEntity);
        const lot = await lots.findOneBy({ idLote: dto.idLote });
        if (!lot) throw new NotFoundException('No se encontró el lote.');

        const movement = await movements.save(
          movements.create({
            lot,
            actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
            orderItemId: null,
            saleItemId: null,
            quantityDelta: dto.cantidadDelta,
            reason: dto.motivo,
          }),
        );
        await audit.save(
          audit.create({
            actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
            accion: 'INVENTARIO_AJUSTADO',
            entidad: 'lotes_inventario',
            idRegistro: lot.idLote,
            detalles: JSON.stringify({ delta: dto.cantidadDelta, motivo: dto.motivo, justificacion: dto.justificacion }),
          }),
        );
        return movement.idMovimiento;
      });
      return { idMovimiento: idMovement, ...(await this.getLot(dto.idLote)) };
    } catch (error: unknown) {
      this.mapInventoryError(error);
    }
  }

  private async getLot(idLote: number) {
    const lot = await this.lots.findOne({ where: { idLote }, relations: { product: true } });
    if (!lot) throw new NotFoundException('No se encontró el lote.');
    return {
      idLote: lot.idLote,
      idProducto: lot.product.idProducto,
      producto: lot.product.nombre,
      numeroLote: lot.numeroLote,
      fechaVencimiento: lot.fechaVencimiento,
      cantidadInicial: lot.cantidadInicial,
      cantidadDisponible: lot.cantidadDisponible,
    };
  }

  private costaRicaDate(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date());
  }

  private mapInventoryError(error: unknown): never {
    let current: unknown = error;
    const visited = new Set<object>();
    while (current && typeof current === 'object' && !visited.has(current)) {
      visited.add(current);
      const candidate = current as { number?: number; driverError?: { number?: number }; cause?: unknown };
      const sqlNumber = candidate.driverError?.number ?? candidate.number;
      if (sqlNumber === 2601 || sqlNumber === 2627) {
        throw new ConflictException('El lote ya existe para este producto.');
      }
      if (sqlNumber === 51001) throw new BadRequestException('No se puede vender inventario vencido.');
      if (sqlNumber === 51002) throw new ConflictException('No hay existencias suficientes para ese ajuste.');
      current = candidate.cause;
    }
    throw error;
  }
}
