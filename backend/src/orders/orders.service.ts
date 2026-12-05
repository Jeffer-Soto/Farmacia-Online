import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CartEntity } from '../database/entities/cart.entity';
import {
  CustomerOrderEntity,
  OrderStatus,
} from '../database/entities/customer-order.entity';
import { AddressEntity } from '../database/entities/address.entity';
import {
  DeliveryEntity,
  DeliveryMethod,
} from '../database/entities/delivery.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { InventoryMovementEntity } from '../database/entities/inventory-movement.entity';
import { OrderItemEntity } from '../database/entities/order-item.entity';
import { PaymentEntity } from '../database/entities/payment.entity';
import { PrescriptionEntity } from '../database/entities/prescription.entity';
import { AuditLogEntity } from '../database/entities/audit-log.entity';
import { UserEntity } from '../database/entities/user.entity';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CheckoutDto } from './dto/checkout.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { ReviewPrescriptionDto } from './dto/review-prescription.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UploadPrescriptionDto } from './dto/upload-prescription.dto';
import { moneyToCents } from '../common/money';

const CUSTOMER_CANCELLABLE: OrderStatus[] = [
  'pendiente_validacion',
  'pendiente_pago',
  'pagado',
];

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(CustomerOrderEntity)
    private readonly orders: Repository<CustomerOrderEntity>,
    @InjectRepository(PrescriptionEntity)
    private readonly prescriptions: Repository<PrescriptionEntity>,
  ) {}

  async checkout(customerId: number, request: CheckoutDto) {
    try {
      const orderId = await this.dataSource.transaction(async (manager) => {
        const carts = manager.getRepository(CartEntity);
        const orderRepository = manager.getRepository(CustomerOrderEntity);
        const orderItems = manager.getRepository(OrderItemEntity);
        const payments = manager.getRepository(PaymentEntity);
        const deliveries = manager.getRepository(DeliveryEntity);
        const lots = manager.getRepository(InventoryLotEntity);
        const movements = manager.getRepository(InventoryMovementEntity);
        const audit = manager.getRepository(AuditLogEntity);
        const addresses = manager.getRepository(AddressEntity);

        const cart = await carts.findOne({
          where: { user: { idUsuario: customerId }, estado: 'activo' },
          relations: { items: { product: { category: true, brand: true } } },
        });
        if (!cart || cart.items.length === 0) {
          throw new BadRequestException('El carrito está vacío.');
        }

        for (const line of cart.items) {
          if (!line.product.estado || !line.product.category.estado) {
            throw new ConflictException(
              `El producto ${line.product.nombre} ya no está disponible.`,
            );
          }
        }

        let address: AddressEntity | null = null;
        if (request.metodoEntrega === 'envio_domicilio') {
          if (!request.idDireccion)
            throw new BadRequestException(
              'Seleccione una dirección de entrega.',
            );
          address = await addresses.findOne({
            where: {
              idDireccion: request.idDireccion,
              estado: true,
              user: { idUsuario: customerId },
            },
          });
          if (!address)
            throw new NotFoundException(
              'No se encontró la dirección de entrega.',
            );
        }

        const subtotalCents = cart.items.reduce(
          (sum, line) =>
            sum + moneyToCents(line.product.precio) * line.cantidad,
          0,
        );
        if (subtotalCents <= 0)
          throw new BadRequestException(
            'El total del pedido debe ser mayor que cero.',
          );

        const requiresPrescription = cart.items.some(
          (line) => line.product.requiereReceta,
        );
        const immediatePayment =
          request.metodoPago === 'tarjeta_simulada' ||
          request.metodoPago === 'sinpe_simulado';
        const orderStatus: OrderStatus = requiresPrescription
          ? 'pendiente_validacion'
          : immediatePayment
            ? 'pagado'
            : 'preparando';
        const order = await orderRepository.save(
          orderRepository.create({
            customer: Object.assign(new UserEntity(), {
              idUsuario: customerId,
            }),
            subtotal: this.centsToMoney(subtotalCents),
            costoEnvio: '0.00',
            total: this.centsToMoney(subtotalCents),
            estado: orderStatus,
            observaciones: request.observaciones?.trim() || null,
          }),
        );

        const savedLines = await orderItems.save(
          cart.items.map((line) =>
            orderItems.create({
              order,
              product: line.product,
              idReceta: null,
              nombreProducto: line.product.nombre,
              cantidad: line.cantidad,
              precioUnitario: line.product.precio,
            }),
          ),
        );

        for (const line of savedLines) {
          const productId = line.product.idProducto;
          const allocationLots = await lots
            .createQueryBuilder('lote')
            .innerJoin('lote.product', 'producto')
            .where('producto.idProducto = :productId', { productId })
            .andWhere('lote.fechaVencimiento >= :today', {
              today: this.costaRicaDate(),
            })
            .andWhere('lote.cantidadDisponible > 0')
            .orderBy('lote.fechaVencimiento', 'ASC')
            .addOrderBy('lote.idLote', 'ASC')
            .getMany();

          let remaining = line.cantidad;
          for (const lot of allocationLots) {
            if (remaining === 0) break;
            const allocation = Math.min(remaining, lot.cantidadDisponible);
            await movements.save(
              movements.create({
                lot,
                actor: Object.assign(new UserEntity(), {
                  idUsuario: customerId,
                }),
                orderItemId: line.idDetallePedido,
                saleItemId: null,
                quantityDelta: -allocation,
                reason: 'venta_pedido',
              }),
            );
            remaining -= allocation;
          }
          if (remaining > 0) {
            throw new ConflictException(
              `Existencias insuficientes para ${line.nombreProducto}.`,
            );
          }
        }

        await payments.save(
          payments.create({
            order,
            saleId: null,
            monto: this.centsToMoney(subtotalCents),
            metodoPago: request.metodoPago,
            estado: requiresPrescription
              ? 'pendiente'
              : immediatePayment
                ? 'aprobado'
                : 'pendiente',
            referencia: null,
          }),
        );
        await deliveries.save(
          deliveries.create({
            order,
            address,
            metodo: request.metodoEntrega,
            estado: 'pendiente',
            observaciones: null,
          }),
        );
        await carts.update(
          { idCarrito: cart.idCarrito, estado: 'activo' },
          { estado: 'convertido' },
        );
        await audit.save(
          audit.create({
            actor: Object.assign(new UserEntity(), { idUsuario: customerId }),
            accion: 'PEDIDO_CREADO',
            entidad: 'pedidos',
            idRegistro: order.idPedido,
            detalles: JSON.stringify({
              total: this.centsToMoney(subtotalCents),
              metodoPago: request.metodoPago,
              metodoEntrega: request.metodoEntrega,
              requiereReceta: requiresPrescription,
            }),
          }),
        );
        return order.idPedido;
      });
      return this.getCustomerOrder(customerId, orderId);
    } catch (error: unknown) {
      this.mapOrderError(error);
    }
  }

  async listCustomerOrders(customerId: number, query: OrderQueryDto) {
    const builder = this.orders
      .createQueryBuilder('pedido')
      .leftJoin('pedido.customer', 'cliente')
      .leftJoinAndSelect('pedido.items', 'detalle')
      .leftJoinAndSelect('pedido.payments', 'pago')
      .leftJoinAndSelect('pedido.delivery', 'entrega')
      .where('cliente.idUsuario = :customerId', { customerId });
    if (query.estado)
      builder.andWhere('pedido.estado = :status', { status: query.estado });
    const [orders, total] = await builder
      .orderBy('pedido.fechaPedido', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return {
      items: orders.map((order) => this.toOrderView(order)),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async listStaffOrders(query: OrderQueryDto) {
    const builder = this.orders
      .createQueryBuilder('pedido')
      .leftJoinAndSelect('pedido.customer', 'cliente')
      .leftJoinAndSelect('pedido.items', 'detalle')
      .leftJoinAndSelect('pedido.payments', 'pago')
      .leftJoinAndSelect('pedido.delivery', 'entrega');
    if (query.estado)
      builder.where('pedido.estado = :status', { status: query.estado });
    const [orders, total] = await builder
      .orderBy('pedido.fechaPedido', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return {
      items: orders.map((order) => this.toOrderView(order, true)),
      page: query.page,
      limit: query.limit,
      total,
    };
  }

  async getCustomerOrder(customerId: number, orderId: number) {
    const order = await this.orders.findOne({
      where: { idPedido: orderId, customer: { idUsuario: customerId } },
      relations: {
        items: { product: true },
        payments: true,
        delivery: { address: true },
      },
    });
    if (!order) throw new NotFoundException('No se encontró el pedido.');
    return this.toOrderView(order);
  }

  async cancelCustomerOrder(
    customerId: number,
    orderId: number,
    dto: CancelOrderDto,
  ) {
    await this.cancelOrder(orderId, customerId, dto.motivo.trim(), true);
    return this.getCustomerOrder(customerId, orderId);
  }

  async cancelStaffOrder(
    actorId: number,
    orderId: number,
    dto: CancelOrderDto,
  ) {
    await this.cancelOrder(orderId, actorId, dto.motivo.trim(), false);
    return this.getStaffOrder(orderId);
  }

  async updateStatus(
    actorId: number,
    orderId: number,
    dto: UpdateOrderStatusDto,
  ) {
    await this.dataSource.transaction(async (manager) => {
      const orders = manager.getRepository(CustomerOrderEntity);
      const deliveries = manager.getRepository(DeliveryEntity);
      const payments = manager.getRepository(PaymentEntity);
      const audit = manager.getRepository(AuditLogEntity);
      const order = await orders.findOne({
        where: { idPedido: orderId },
        relations: { delivery: true, payments: true },
      });
      if (!order) throw new NotFoundException('No se encontró el pedido.');
      this.assertTransition(order.estado, dto.estado, order.delivery?.metodo);

      const changed = await orders.update(
        { idPedido: orderId, estado: order.estado },
        { estado: dto.estado },
      );
      if (changed.affected !== 1)
        throw new ConflictException(
          'El pedido cambió mientras se actualizaba.',
        );

      if (order.delivery) {
        await deliveries.update(
          { idEntrega: order.delivery.idEntrega },
          {
            estado: this.deliveryState(dto.estado, order.delivery.metodo),
            fechaActualizacion: new Date(),
          },
        );
      }
      if (dto.estado === 'entregado') {
        for (const payment of order.payments) {
          if (payment.estado === 'pendiente') {
            await payments.update(
              { idPago: payment.idPago },
              { estado: 'aprobado' },
            );
          }
        }
      }
      await audit.save(
        audit.create({
          actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
          accion: 'ESTADO_PEDIDO_ACTUALIZADO',
          entidad: 'pedidos',
          idRegistro: orderId,
          detalles: JSON.stringify({
            anterior: order.estado,
            nuevo: dto.estado,
          }),
        }),
      );
    });
    return this.getStaffOrder(orderId);
  }

  async uploadPrescription(
    customerId: number,
    orderId: number,
    dto: UploadPrescriptionDto,
  ) {
    const idPrescription = await this.dataSource.transaction(
      async (manager) => {
        const orders = manager.getRepository(CustomerOrderEntity);
        const prescriptions = manager.getRepository(PrescriptionEntity);
        const details = manager.getRepository(OrderItemEntity);
        const audit = manager.getRepository(AuditLogEntity);
        const order = await orders.findOne({
          where: {
            idPedido: orderId,
            customer: { idUsuario: customerId },
            estado: 'pendiente_validacion',
          },
          relations: { items: { product: true } },
        });
        if (!order)
          throw new NotFoundException(
            'No se encontró un pedido pendiente de validación.',
          );
        const prescriptionItems = order.items.filter(
          (item) => item.product.requiereReceta,
        );
        if (prescriptionItems.length === 0)
          throw new BadRequestException('Este pedido no requiere receta.');
        if (
          dto.fechaEmision &&
          dto.fechaVencimiento &&
          dto.fechaVencimiento < dto.fechaEmision
        ) {
          throw new BadRequestException(
            'La fecha de vencimiento no puede ser anterior a la emisión.',
          );
        }
        const today = this.costaRicaDate();
        if (dto.fechaEmision && dto.fechaEmision > today) {
          throw new BadRequestException(
            'La fecha de emisión no puede estar en el futuro.',
          );
        }
        if (dto.fechaVencimiento && dto.fechaVencimiento < today) {
          throw new BadRequestException(
            'No se puede adjuntar una receta vencida.',
          );
        }
        const alreadyPending = await prescriptions.findOne({
          where: { order: { idPedido: orderId }, estado: 'pendiente' },
        });
        if (alreadyPending)
          throw new ConflictException(
            'El pedido ya tiene una receta pendiente de revisión.',
          );

        const prescription = await prescriptions.save(
          prescriptions.create({
            order,
            customer: Object.assign(new UserEntity(), {
              idUsuario: customerId,
            }),
            reviewedBy: null,
            archivoUrl: dto.archivoUrl,
            fechaEmision: dto.fechaEmision ?? null,
            fechaVencimiento: dto.fechaVencimiento ?? null,
            fechaRevision: null,
            estado: 'pendiente',
            observaciones: null,
          }),
        );
        for (const item of prescriptionItems) {
          await details.update(
            { idDetallePedido: item.idDetallePedido },
            { idReceta: prescription.idReceta },
          );
        }
        await audit.save(
          audit.create({
            actor: Object.assign(new UserEntity(), { idUsuario: customerId }),
            accion: 'RECETA_ADJUNTADA',
            entidad: 'recetas_medicas',
            idRegistro: prescription.idReceta,
            detalles: JSON.stringify({ idPedido: orderId }),
          }),
        );
        return prescription.idReceta;
      },
    );
    return {
      idReceta: idPrescription,
      idPedido: orderId,
      estado: 'pendiente' as const,
    };
  }

  async listPendingPrescriptions() {
    const rows = await this.prescriptions.find({
      where: { estado: 'pendiente' },
      relations: { order: true, customer: true },
      order: { idReceta: 'ASC' },
    });
    return rows.map((recipe) => ({
      idReceta: recipe.idReceta,
      idPedido: recipe.order.idPedido,
      idCliente: recipe.customer.idUsuario,
      cliente: `${recipe.customer.nombre} ${recipe.customer.apellidos}`,
      archivoUrl: recipe.archivoUrl,
      fechaEmision: recipe.fechaEmision,
      fechaVencimiento: recipe.fechaVencimiento,
    }));
  }

  async reviewPrescription(
    actorId: number,
    orderId: number,
    prescriptionId: number,
    dto: ReviewPrescriptionDto,
  ) {
    await this.dataSource.transaction(async (manager) => {
      const orders = manager.getRepository(CustomerOrderEntity);
      const prescriptions = manager.getRepository(PrescriptionEntity);
      const details = manager.getRepository(OrderItemEntity);
      const payments = manager.getRepository(PaymentEntity);
      const deliveries = manager.getRepository(DeliveryEntity);
      const audit = manager.getRepository(AuditLogEntity);
      const recipe = await prescriptions.findOne({
        where: {
          idReceta: prescriptionId,
          order: { idPedido: orderId },
          estado: 'pendiente',
        },
        relations: {
          order: { items: { product: true }, payments: true, delivery: true },
        },
      });
      if (!recipe || recipe.order.estado !== 'pendiente_validacion') {
        throw new NotFoundException(
          'No se encontró una receta pendiente para este pedido.',
        );
      }
      const expired = Boolean(
        recipe.fechaVencimiento &&
        recipe.fechaVencimiento < this.costaRicaDate(),
      );
      const reviewState = expired ? 'rechazada' : dto.estado;
      const reviewObservations = expired
        ? 'La receta está vencida.'
        : (dto.observaciones?.trim() ?? null);
      const reviewed = await prescriptions.update(
        { idReceta: prescriptionId, estado: 'pendiente' },
        {
          estado: reviewState,
          reviewedBy: Object.assign(new UserEntity(), { idUsuario: actorId }),
          fechaRevision: new Date(),
          observaciones: reviewObservations,
        },
      );
      if (reviewed.affected !== 1)
        throw new ConflictException('La receta ya fue revisada.');

      if (reviewState === 'rechazada') {
        await this.restoreOrderInventory(manager, recipe.order, actorId);
        const cancelled = await orders.update(
          { idPedido: orderId, estado: 'pendiente_validacion' },
          {
            estado: 'cancelado',
            observaciones: 'Pedido cancelado: receta médica rechazada.',
          },
        );
        if (cancelled.affected !== 1)
          throw new ConflictException(
            'El pedido cambió durante la revisión de la receta.',
          );
        for (const payment of recipe.order.payments) {
          await payments.update(
            { idPago: payment.idPago },
            { estado: 'rechazado' },
          );
        }
        if (recipe.order.delivery) {
          await deliveries.update(
            { idEntrega: recipe.order.delivery.idEntrega },
            { estado: 'cancelado' },
          );
        }
      } else {
        const orderItems = await details.find({
          where: { order: { idPedido: orderId } },
          relations: { product: true },
        });
        const allCovered = orderItems
          .filter((item) => item.product.requiereReceta)
          .every((item) => item.idReceta === prescriptionId);
        if (!allCovered)
          throw new ConflictException(
            'Falta una receta aprobada para cada producto regulado.',
          );

        const payment = recipe.order.payments[0];
        const immediate =
          payment?.metodoPago === 'tarjeta_simulada' ||
          payment?.metodoPago === 'sinpe_simulado';
        const nextStatus: OrderStatus = immediate ? 'pagado' : 'preparando';
        const advanced = await orders.update(
          { idPedido: orderId, estado: 'pendiente_validacion' },
          { estado: nextStatus },
        );
        if (advanced.affected !== 1)
          throw new ConflictException(
            'El pedido cambió durante la revisión de la receta.',
          );
        if (payment && immediate)
          await payments.update(
            { idPago: payment.idPago },
            { estado: 'aprobado' },
          );
      }

      await audit.save(
        audit.create({
          actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
          accion:
            reviewState === 'aprobada' ? 'RECETA_APROBADA' : 'RECETA_RECHAZADA',
          entidad: 'recetas_medicas',
          idRegistro: prescriptionId,
          detalles: JSON.stringify({
            idPedido: orderId,
            observaciones: reviewObservations,
          }),
        }),
      );
    });
    return this.getStaffOrder(orderId);
  }

  private async cancelOrder(
    orderId: number,
    actorId: number,
    reason: string,
    customerRequest: boolean,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const orders = manager.getRepository(CustomerOrderEntity);
      const order = await orders.findOne({
        where: {
          idPedido: orderId,
          ...(customerRequest ? { customer: { idUsuario: actorId } } : {}),
        },
        relations: { items: true, payments: true, delivery: true },
      });
      if (!order) throw new NotFoundException('No se encontró el pedido.');
      const allowed = customerRequest
        ? CUSTOMER_CANCELLABLE.includes(order.estado)
        : [
            'pendiente_validacion',
            'pendiente_pago',
            'pagado',
            'preparando',
            'listo_retiro',
          ].includes(order.estado);
      if (!allowed)
        throw new ConflictException(
          'El pedido ya avanzó a un estado que no permite cancelación.',
        );

      await this.restoreOrderInventory(manager, order, actorId);
      const updated = await orders.update(
        { idPedido: orderId, estado: order.estado },
        { estado: 'cancelado', observaciones: reason },
      );
      if (updated.affected !== 1)
        throw new ConflictException('El pedido cambió mientras se cancelaba.');
      for (const payment of order.payments) {
        await manager.getRepository(PaymentEntity).update(
          { idPago: payment.idPago },
          {
            estado: payment.estado === 'aprobado' ? 'reembolsado' : 'rechazado',
          },
        );
      }
      if (order.delivery) {
        await manager
          .getRepository(DeliveryEntity)
          .update(
            { idEntrega: order.delivery.idEntrega },
            { estado: 'cancelado' },
          );
      }
      await manager
        .getRepository(PrescriptionEntity)
        .update(
          { order: { idPedido: orderId }, estado: 'pendiente' },
          { estado: 'rechazada', observaciones: 'Pedido cancelado.' },
        );
      await manager.getRepository(AuditLogEntity).save(
        manager.getRepository(AuditLogEntity).create({
          actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
          accion: 'PEDIDO_CANCELADO',
          entidad: 'pedidos',
          idRegistro: orderId,
          detalles: JSON.stringify({
            motivo: reason,
            solicitadoPorCliente: customerRequest,
          }),
        }),
      );
    });
  }

  private async restoreOrderInventory(
    manager: import('typeorm').EntityManager,
    order: CustomerOrderEntity,
    actorId: number,
  ): Promise<void> {
    const movements = manager.getRepository(InventoryMovementEntity);
    for (const item of order.items) {
      const allocations = await movements.find({
        where: { orderItemId: item.idDetallePedido },
        relations: { lot: true },
      });
      for (const movement of allocations) {
        if (movement.quantityDelta >= 0) continue;
        await movements.save(
          movements.create({
            lot: movement.lot,
            actor: Object.assign(new UserEntity(), { idUsuario: actorId }),
            orderItemId: item.idDetallePedido,
            saleItemId: null,
            quantityDelta: -movement.quantityDelta,
            reason: 'cancelacion',
          }),
        );
      }
    }
  }

  private async getStaffOrder(orderId: number) {
    const order = await this.orders.findOne({
      where: { idPedido: orderId },
      relations: {
        customer: true,
        items: true,
        payments: true,
        delivery: { address: true },
      },
    });
    if (!order) throw new NotFoundException('No se encontró el pedido.');
    return this.toOrderView(order, true);
  }

  private toOrderView(order: CustomerOrderEntity, withCustomer = false) {
    return {
      idPedido: order.idPedido,
      fechaPedido: order.fechaPedido,
      estado: order.estado,
      subtotal: order.subtotal,
      costoEnvio: order.costoEnvio,
      total: order.total,
      observaciones: order.observaciones,
      ...(withCustomer && order.customer
        ? {
            cliente: {
              idUsuario: order.customer.idUsuario,
              nombre: order.customer.nombre,
              apellidos: order.customer.apellidos,
            },
          }
        : {}),
      detalle: (order.items ?? []).map((item) => ({
        idDetallePedido: item.idDetallePedido,
        idProducto: item.product?.idProducto,
        nombre: item.nombreProducto,
        cantidad: item.cantidad,
        precioUnitario: item.precioUnitario,
        subtotal: item.subtotal,
        requiereReceta: item.product?.requiereReceta,
        recetaAdjunta: item.idReceta !== null,
      })),
      pago: (order.payments ?? []).map((payment) => ({
        metodo: payment.metodoPago,
        estado: payment.estado,
        monto: payment.monto,
      })),
      entrega: order.delivery
        ? {
            metodo: order.delivery.metodo,
            estado: order.delivery.estado,
            direccion: order.delivery.address
              ? {
                  provincia: order.delivery.address.provincia,
                  canton: order.delivery.address.canton,
                  distrito: order.delivery.address.distrito,
                  direccionExacta: order.delivery.address.direccionExacta,
                }
              : null,
          }
        : null,
    };
  }

  private assertTransition(
    current: OrderStatus,
    next: OrderStatus,
    method?: DeliveryMethod,
  ): void {
    const allowed: Record<OrderStatus, OrderStatus[]> = {
      pendiente_validacion: [],
      pendiente_pago: ['pagado', 'preparando'],
      pagado: ['preparando'],
      preparando: ['listo_retiro', 'enviado'],
      listo_retiro: ['entregado'],
      enviado: ['entregado'],
      entregado: [],
      cancelado: [],
    };
    if (!allowed[current].includes(next)) {
      throw new ConflictException(
        `Transición inválida del pedido: ${current} → ${next}.`,
      );
    }
    if (next === 'listo_retiro' && method !== 'retiro_sucursal') {
      throw new BadRequestException(
        'Solo los pedidos para retiro pueden quedar listos para retiro.',
      );
    }
    if (next === 'enviado' && method !== 'envio_domicilio') {
      throw new BadRequestException(
        'Solo los pedidos a domicilio pueden marcarse como enviados.',
      );
    }
  }

  private deliveryState(status: OrderStatus, method: DeliveryMethod) {
    if (status === 'preparando') return 'preparando' as const;
    if (status === 'listo_retiro') return 'listo_retiro' as const;
    if (status === 'enviado') return 'en_camino' as const;
    if (status === 'entregado') return 'entregado' as const;
    return method === 'retiro_sucursal'
      ? ('pendiente' as const)
      : ('pendiente' as const);
  }

  private centsToMoney(cents: number): string {
    return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
  }

  private costaRicaDate(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Costa_Rica',
    }).format(new Date());
  }

  private mapOrderError(error: unknown): never {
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
        throw new ConflictException('No se puede vender un lote vencido.');
      if (code === 51002)
        throw new ConflictException(
          'Las existencias cambiaron; revise el carrito.',
        );
      if (code === 2601 || code === 2627)
        throw new ConflictException(
          'El carrito o pedido cambió en otra solicitud.',
        );
      current = candidate.cause;
    }
    throw error;
  }
}
