import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { InventoryMovementEntity } from '../database/entities/inventory-movement.entity';
import { PaymentEntity } from '../database/entities/payment.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { SaleItemEntity } from '../database/entities/sale-item.entity';
import { SaleEntity } from '../database/entities/sale.entity';
import { UserEntity } from '../database/entities/user.entity';
import { CancelSaleDto } from './dto/cancel-sale.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesQueryDto } from './dto/sales-query.dto';
import { moneyToCents } from '../common/money';

@Injectable()
export class SalesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(SaleEntity)
    private readonly sales: Repository<SaleEntity>,
  ) {}

  async create(dto: CreateSaleDto, employeeId: number) {
    const productIds = dto.items.map((item) => item.idProducto);
    if (new Set(productIds).size !== productIds.length)
      throw new BadRequestException(
        'Consolide las cantidades de productos repetidos.',
      );
    try {
      const saleId = await this.dataSource.transaction(async (manager) => {
        const users = manager.getRepository(UserEntity);
        const products = manager.getRepository(ProductEntity);
        const sales = manager.getRepository(SaleEntity);
        const details = manager.getRepository(SaleItemEntity);
        const lots = manager.getRepository(InventoryLotEntity);
        const movements = manager.getRepository(InventoryMovementEntity);
        const payments = manager.getRepository(PaymentEntity);
        const audit = manager.getRepository(AuditLogEntity);

        const employee = await users.findOne({
          where: { idUsuario: employeeId, estado: true },
          relations: { role: true },
        });
        if (
          !employee ||
          !['Administrador', 'Dependiente'].includes(employee.role.nombre)
        ) {
          throw new NotFoundException('No se encontró un empleado activo.');
        }
        let customer: UserEntity | null = null;
        if (dto.idCliente) {
          customer = await users.findOne({
            where: {
              idUsuario: dto.idCliente,
              estado: true,
              role: { nombre: 'Cliente', estado: true },
            },
            relations: { role: true },
          });
          if (!customer)
            throw new NotFoundException('No se encontró el cliente activo.');
        }
        const productsFound = await products.find({
          where: {
            idProducto: In(productIds),
            estado: true,
            category: { estado: true },
          },
          relations: { category: true },
        });
        const byId = new Map(
          productsFound.map((product) => [product.idProducto, product]),
        );
        if (byId.size !== productIds.length)
          throw new NotFoundException('Uno o más productos no están activos.');

        const lineData = dto.items.map((line) => {
          const product = byId.get(line.idProducto)!;
          const unitCents = moneyToCents(product.precio);
          const lineCents = unitCents * line.cantidad;
          if (!Number.isSafeInteger(lineCents))
            throw new BadRequestException(
              'El total de la venta es demasiado alto.',
            );
          return { product, quantity: line.cantidad, unitCents, lineCents };
        });
        const totalCents = lineData.reduce(
          (sum, line) => sum + line.lineCents,
          0,
        );
        if (totalCents <= 0 || totalCents > 999_999_999_999)
          throw new BadRequestException(
            'El total de la venta está fuera del rango permitido.',
          );

        const sale = await sales.save(
          sales.create({
            customer,
            employee,
            subtotal: this.centsToMoney(totalCents),
            total: this.centsToMoney(totalCents),
            estado: 'completada',
          }),
        );
        const savedDetails = await details.save(
          lineData.map((line) =>
            details.create({
              sale,
              product: line.product,
              cantidad: line.quantity,
              precioUnitario: line.product.precio,
            }),
          ),
        );

        for (let index = 0; index < savedDetails.length; index++) {
          const detail = savedDetails[index];
          let remaining = lineData[index].quantity;
          const availableLots = await lots
            .createQueryBuilder('lote')
            .innerJoin('lote.product', 'producto')
            .where('producto.idProducto = :productId', {
              productId: detail.product.idProducto,
            })
            .andWhere('lote.fechaVencimiento >= :today', {
              today: this.costaRicaDate(),
            })
            .andWhere('lote.cantidadDisponible > 0')
            .orderBy('lote.fechaVencimiento', 'ASC')
            .addOrderBy('lote.idLote', 'ASC')
            .getMany();
          for (const lot of availableLots) {
            if (remaining === 0) break;
            const allocated = Math.min(remaining, lot.cantidadDisponible);
            await movements.save(
              movements.create({
                lot,
                actor: employee,
                orderItemId: null,
                saleItemId: detail.idDetalleVenta,
                quantityDelta: -allocated,
                reason: 'venta_pos',
              }),
            );
            remaining -= allocated;
          }
          if (remaining > 0)
            throw new ConflictException(
              `Existencias insuficientes para ${detail.product.nombre}.`,
            );
        }

        await payments.save(
          payments.create({
            order: null,
            saleId: sale.idVenta,
            monto: this.centsToMoney(totalCents),
            metodoPago: dto.metodoPago,
            estado: 'aprobado',
            referencia: null,
          }),
        );
        await audit.save(
          audit.create({
            actor: employee,
            accion: 'VENTA_POS_REGISTRADA',
            entidad: 'ventas',
            idRegistro: sale.idVenta,
            detalles: JSON.stringify({
              total: this.centsToMoney(totalCents),
              idCliente: customer?.idUsuario ?? null,
              lineas: savedDetails.length,
            }),
          }),
        );
        return sale.idVenta;
      });
      return this.get(saleId);
    } catch (error: unknown) {
      this.mapSaleError(error);
    }
  }

  async list(query: SalesQueryDto) {
    if (
      query.desde &&
      query.hasta &&
      query.desde.slice(0, 10) > query.hasta.slice(0, 10)
    ) {
      throw new BadRequestException(
        'La fecha inicial no puede ser posterior a la fecha final.',
      );
    }
    const builder = this.sales
      .createQueryBuilder('venta')
      .leftJoinAndSelect('venta.customer', 'cliente')
      .leftJoinAndSelect('venta.employee', 'empleado');
    const desdeUtc = query.desde
      ? this.utcCostaRicaBoundary(query.desde)
      : undefined;
    const hastaUtc = query.hasta
      ? this.utcCostaRicaBoundary(this.nextDate(query.hasta))
      : undefined;
    if (desdeUtc)
      builder.andWhere('venta.fechaVenta >= :desdeUtc', { desdeUtc });
    if (hastaUtc)
      builder.andWhere('venta.fechaVenta < :hastaUtc', { hastaUtc });
    const [rows, total] = await builder
      .orderBy('venta.fechaVenta', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return {
      items: rows.map((sale) => this.view(sale)),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async get(id: number) {
    const sale = await this.sales.findOne({
      where: { idVenta: id },
      relations: { customer: true, employee: true, items: { product: true } },
    });
    if (!sale) throw new NotFoundException('No se encontró la venta.');
    return this.view(sale);
  }

  async cancel(id: number, employeeId: number, dto: CancelSaleDto) {
    try {
      await this.dataSource.transaction(async (manager) => {
        const sales = manager.getRepository(SaleEntity);
        const sale = await sales.findOne({
          where: { idVenta: id },
          relations: { employee: true, items: true },
        });
        if (!sale) throw new NotFoundException('No se encontró la venta.');
        if (sale.estado !== 'completada')
          throw new ConflictException('La venta ya fue anulada.');

        const movements = manager.getRepository(InventoryMovementEntity);
        for (const item of sale.items) {
          const allocations = await movements.find({
            where: { saleItemId: item.idDetalleVenta },
            relations: { lot: true },
          });
          for (const movement of allocations) {
            if (movement.quantityDelta >= 0) continue;
            await movements.save(
              movements.create({
                lot: movement.lot,
                actor: Object.assign(new UserEntity(), {
                  idUsuario: employeeId,
                }),
                orderItemId: null,
                saleItemId: item.idDetalleVenta,
                quantityDelta: -movement.quantityDelta,
                reason: 'devolucion',
              }),
            );
          }
        }
        const update = await sales.update(
          { idVenta: id, estado: 'completada' },
          { estado: 'anulada' },
        );
        if (update.affected !== 1)
          throw new ConflictException('La venta cambió mientras se anulaba.');
        await manager
          .getRepository(PaymentEntity)
          .update({ saleId: id }, { estado: 'reembolsado' });
        const audit = manager.getRepository(AuditLogEntity);
        await audit.save(
          audit.create({
            actor: Object.assign(new UserEntity(), { idUsuario: employeeId }),
            accion: 'VENTA_POS_ANULADA',
            entidad: 'ventas',
            idRegistro: id,
            detalles: JSON.stringify({ motivo: dto.motivo.trim() }),
          }),
        );
      });
      return this.get(id);
    } catch (error: unknown) {
      this.mapSaleError(error);
    }
  }

  private view(sale: SaleEntity) {
    return {
      idVenta: sale.idVenta,
      fechaVenta: sale.fechaVenta,
      estado: sale.estado,
      subtotal: sale.subtotal,
      total: sale.total,
      cliente: sale.customer
        ? {
            idUsuario: sale.customer.idUsuario,
            nombre: sale.customer.nombre,
            apellidos: sale.customer.apellidos,
          }
        : null,
      empleado: sale.employee
        ? {
            idUsuario: sale.employee.idUsuario,
            nombre: sale.employee.nombre,
            apellidos: sale.employee.apellidos,
          }
        : null,
      detalle: (sale.items ?? []).map((item) => ({
        idDetalleVenta: item.idDetalleVenta,
        idProducto: item.product?.idProducto,
        nombre: item.product?.nombre,
        cantidad: item.cantidad,
        precioUnitario: item.precioUnitario,
        subtotal:
          item.subtotal ??
          this.centsToMoney(moneyToCents(item.precioUnitario) * item.cantidad),
      })),
    };
  }

  private centsToMoney(value: number): string {
    return `${Math.floor(value / 100)}.${String(value % 100).padStart(2, '0')}`;
  }

  private costaRicaDate(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Costa_Rica',
    }).format(new Date());
  }

  private utcCostaRicaBoundary(date: string): string {
    return `${date.slice(0, 10)}T06:00:00`;
  }

  private nextDate(date: string): string {
    const day = new Date(`${date.slice(0, 10)}T00:00:00.000Z`);
    day.setUTCDate(day.getUTCDate() + 1);
    return day.toISOString().slice(0, 10);
  }

  private mapSaleError(error: unknown): never {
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
      if (code === 51001)
        throw new ConflictException('No se puede vender inventario vencido.');
      if (code === 51002)
        throw new ConflictException(
          'Las existencias cambiaron; actualice la venta.',
        );
      if (code === 2601 || code === 2627)
        throw new ConflictException('La venta cambió en otra solicitud.');
      current = candidate.cause;
    }
    throw error;
  }
}
