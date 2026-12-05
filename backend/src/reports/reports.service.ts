import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductEntity } from '../database/entities/product.entity';
import { SaleEntity } from '../database/entities/sale.entity';
import { InventoryReportQueryDto } from './dto/inventory-report-query.dto';
import { SalesReportQueryDto } from './dto/sales-report-query.dto';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(SaleEntity) private readonly sales: Repository<SaleEntity>,
    @InjectRepository(ProductEntity) private readonly products: Repository<ProductEntity>,
  ) {}

  async salesByDay(fecha: string) {
    this.validateDateRange(fecha, fecha);
    const desdeUtc = this.utcCostaRicaBoundary(fecha);
    const hastaUtc = this.utcCostaRicaBoundary(this.nextDate(fecha));
    const result = await this.sales.createQueryBuilder('venta')
      .select('COUNT(venta.idVenta)', 'cantidadVentas')
      .addSelect('COALESCE(SUM(venta.total), 0)', 'totalVentas')
      .where('venta.estado = :status', { status: 'completada' })
      .andWhere('venta.fechaVenta >= :desdeUtc', { desdeUtc })
      .andWhere('venta.fechaVenta < :hastaUtc', { hastaUtc })
      .getRawOne<{ cantidadVentas: number | string; totalVentas: number | string }>();
    const sales = await this.sales.createQueryBuilder('venta')
      .leftJoin('venta.customer', 'cliente')
      .leftJoin('venta.employee', 'empleado')
      .select('venta.idVenta', 'idVenta')
      .addSelect('venta.fechaVenta', 'fechaVenta')
      .addSelect('venta.subtotal', 'subtotal')
      .addSelect('venta.total', 'total')
      .addSelect('venta.estado', 'estado')
      .addSelect('cliente.idUsuario', 'idCliente')
      .addSelect('cliente.nombre', 'clienteNombre')
      .addSelect('cliente.apellidos', 'clienteApellidos')
      .addSelect('empleado.idUsuario', 'idEmpleado')
      .addSelect('empleado.nombre', 'empleadoNombre')
      .addSelect('empleado.apellidos', 'empleadoApellidos')
      .where('venta.estado = :status', { status: 'completada' })
      .andWhere('venta.fechaVenta >= :desdeUtc', { desdeUtc })
      .andWhere('venta.fechaVenta < :hastaUtc', { hastaUtc })
      .orderBy('venta.fechaVenta', 'ASC')
      .getRawMany();
    return {
      fecha,
      cantidadVentas: Number(result?.cantidadVentas ?? 0),
      totalVentas: this.money(result?.totalVentas ?? 0),
      ventas: sales.map((sale) => ({
        idVenta: Number(sale.idVenta),
        fechaVenta: sale.fechaVenta,
        subtotal: this.money(sale.subtotal),
        total: this.money(sale.total),
        idCliente: sale.idCliente === null ? null : Number(sale.idCliente),
        cliente: sale.idCliente === null ? 'Venta sin cliente' : `${sale.clienteNombre} ${sale.clienteApellidos}`,
        idEmpleado: Number(sale.idEmpleado),
        empleado: `${sale.empleadoNombre} ${sale.empleadoApellidos}`,
      })),
    };
  }

  async salesByRange(query: SalesReportQueryDto) {
    this.validateDateRange(query.desde, query.hasta);
    const desdeUtc = this.utcCostaRicaBoundary(query.desde);
    const hastaUtc = this.utcCostaRicaBoundary(this.nextDate(query.hasta));
    const totals = await this.sales.createQueryBuilder('venta')
      .select('COUNT(venta.idVenta)', 'cantidadVentas')
      .addSelect('COALESCE(SUM(venta.total), 0)', 'totalVentas')
      .where('venta.estado = :status', { status: 'completada' })
      .andWhere('venta.fechaVenta >= :desdeUtc', { desdeUtc })
      .andWhere('venta.fechaVenta < :hastaUtc', { hastaUtc })
      .getRawOne<{ cantidadVentas: number | string; totalVentas: number | string }>();
    const daily = await this.sales.createQueryBuilder('venta')
      .select('CONVERT(date, DATEADD(hour, -6, venta.fechaVenta))', 'fecha')
      .addSelect('COUNT(venta.idVenta)', 'cantidadVentas')
      .addSelect('SUM(venta.total)', 'totalVentas')
      .where('venta.estado = :status', { status: 'completada' })
      .andWhere('venta.fechaVenta >= :desdeUtc', { desdeUtc })
      .andWhere('venta.fechaVenta < :hastaUtc', { hastaUtc })
      .groupBy('CONVERT(date, DATEADD(hour, -6, venta.fechaVenta))')
      .orderBy('CONVERT(date, DATEADD(hour, -6, venta.fechaVenta))', 'ASC')
      .getRawMany<{ fecha: string; cantidadVentas: number | string; totalVentas: number | string }>();
    return {
      desde: query.desde,
      hasta: query.hasta,
      cantidadVentas: Number(totals?.cantidadVentas ?? 0),
      totalVentas: this.money(totals?.totalVentas ?? 0),
      porDia: daily.map((row) => ({ fecha: row.fecha, cantidadVentas: Number(row.cantidadVentas), totalVentas: this.money(row.totalVentas) })),
    };
  }

  async inventory(query: InventoryReportQueryDto) {
    const today = this.costaRicaDate();
    const raw = await this.products.createQueryBuilder('producto')
      .innerJoin('producto.category', 'categoria')
      .leftJoin('producto.brand', 'marca')
      .leftJoin('producto.lots', 'lote')
      .select('producto.idProducto', 'idProducto')
      .addSelect('producto.codigo', 'codigo')
      .addSelect('producto.nombre', 'producto')
      .addSelect('categoria.nombre', 'categoria')
      .addSelect('categoria.idCategoria', 'idCategoria')
      .addSelect('marca.nombre', 'marca')
      .addSelect('producto.cantidadMinima', 'cantidadMinima')
      .addSelect('COALESCE(SUM(CASE WHEN lote.fechaVencimiento >= :today THEN lote.cantidadDisponible ELSE 0 END), 0)', 'cantidadVendible')
      .addSelect('COALESCE(SUM(CASE WHEN lote.fechaVencimiento < :today THEN lote.cantidadDisponible ELSE 0 END), 0)', 'cantidadVencida')
      .where('producto.estado = :active', { active: true })
      .setParameter('today', today)
      .groupBy('producto.idProducto')
      .addGroupBy('producto.codigo')
      .addGroupBy('producto.nombre')
      .addGroupBy('categoria.nombre')
      .addGroupBy('categoria.idCategoria')
      .addGroupBy('marca.nombre')
      .addGroupBy('producto.cantidadMinima')
      .orderBy('producto.nombre', 'ASC')
      .getRawMany<{
        idProducto: number | string; codigo: string; producto: string; categoria: string; idCategoria: number | string; marca: string | null;
        cantidadMinima: number | string; cantidadVendible: number | string; cantidadVencida: number | string;
      }>();

    let rows = raw.map((row) => ({
      idProducto: Number(row.idProducto),
      codigo: row.codigo,
      producto: row.producto,
      categoria: row.categoria,
      idCategoria: Number(row.idCategoria),
      marca: row.marca,
      cantidadMinima: Number(row.cantidadMinima),
      cantidadVendible: Number(row.cantidadVendible),
      cantidadVencida: Number(row.cantidadVencida),
      bajoMinimo: Number(row.cantidadVendible) <= Number(row.cantidadMinima),
    }));
    if (query.idCategoria) rows = rows.filter((row) => row.idCategoria === query.idCategoria);
    if (query.bajoMinimo !== undefined) rows = rows.filter((row) => row.bajoMinimo === query.bajoMinimo);
    const total = rows.length;
    const items = rows.slice((query.page - 1) * query.limit, query.page * query.limit);
    return { items, page: query.page, limit: query.limit, total };
  }

  private validateDateRange(from: string, to: string): void {
    if (from.slice(0, 10) > to.slice(0, 10)) throw new BadRequestException('La fecha inicial no puede ser posterior a la fecha final.');
  }

  private utcCostaRicaBoundary(date: string): string {
    return `${date.slice(0, 10)}T06:00:00`;
  }

  private nextDate(date: string): string {
    const day = new Date(`${date.slice(0, 10)}T00:00:00.000Z`);
    day.setUTCDate(day.getUTCDate() + 1);
    return day.toISOString().slice(0, 10);
  }

  private money(value: string | number): string {
    return Number(value).toFixed(2);
  }

  private costaRicaDate(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date());
  }
}
