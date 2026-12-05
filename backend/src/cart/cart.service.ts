import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartEntity } from '../database/entities/cart.entity';
import { CartItemEntity } from '../database/entities/cart-item.entity';
import { InventoryLotEntity } from '../database/entities/inventory-lot.entity';
import { ProductEntity } from '../database/entities/product.entity';
import { UserEntity } from '../database/entities/user.entity';
import { moneyToCents } from '../common/money';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartEntity)
    private readonly carts: Repository<CartEntity>,
    @InjectRepository(CartItemEntity)
    private readonly items: Repository<CartItemEntity>,
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
    @InjectRepository(InventoryLotEntity)
    private readonly lots: Repository<InventoryLotEntity>,
  ) {}

  async getCart(userId: number) {
    const cart = await this.getOrCreateCart(userId);
    return this.toCartView(cart);
  }

  async addItem(userId: number, dto: AddCartItemDto) {
    const product = await this.products.findOne({
      where: {
        idProducto: dto.idProducto,
        estado: true,
        category: { estado: true },
      },
      relations: { category: true, brand: true },
    });
    if (!product) throw new NotFoundException('No se encontró el producto.');

    const cart = await this.getOrCreateCart(userId);
    const existing = await this.items.findOne({
      where: {
        cart: { idCarrito: cart.idCarrito },
        product: { idProducto: product.idProducto },
      },
    });
    const quantity = (existing?.cantidad ?? 0) + dto.cantidad;
    const available = await this.sellableQuantity(product.idProducto);
    if (quantity > available)
      throw new ConflictException(
        'No hay existencias suficientes para esa cantidad.',
      );

    try {
      if (existing) {
        await this.items.update(
          {
            idDetalleCarrito: existing.idDetalleCarrito,
            cart: { idCarrito: cart.idCarrito },
          },
          { cantidad: quantity },
        );
      } else {
        await this.items.save(
          this.items.create({
            cart,
            product,
            cantidad: quantity,
          }),
        );
      }
    } catch (error: unknown) {
      if (this.isDuplicateKey(error))
        throw new ConflictException(
          'El artículo ya fue agregado al carrito. Actualice la cantidad.',
        );
      throw error;
    }
    return this.getCart(userId);
  }

  async updateItem(userId: number, itemId: number, dto: UpdateCartItemDto) {
    const item = await this.items.findOne({
      where: {
        idDetalleCarrito: itemId,
        cart: { user: { idUsuario: userId }, estado: 'activo' },
      },
      relations: { cart: true, product: true },
    });
    if (!item)
      throw new NotFoundException('No se encontró el artículo en el carrito.');
    const available = await this.sellableQuantity(item.product.idProducto);
    if (dto.cantidad > available)
      throw new ConflictException(
        'No hay existencias suficientes para esa cantidad.',
      );
    await this.items.update(
      { idDetalleCarrito: itemId, cart: { idCarrito: item.cart.idCarrito } },
      { cantidad: dto.cantidad },
    );
    return this.getCart(userId);
  }

  async removeItem(userId: number, itemId: number): Promise<void> {
    const item = await this.items.findOne({
      where: {
        idDetalleCarrito: itemId,
        cart: { user: { idUsuario: userId }, estado: 'activo' },
      },
      relations: { cart: true },
    });
    if (!item)
      throw new NotFoundException('No se encontró el artículo en el carrito.');
    await this.items.delete({
      idDetalleCarrito: itemId,
      cart: { idCarrito: item.cart.idCarrito },
    });
  }

  async getOrCreateCart(userId: number): Promise<CartEntity> {
    const existing = await this.carts.findOne({
      where: { user: { idUsuario: userId }, estado: 'activo' },
      relations: { items: { product: { category: true, brand: true } } },
    });
    if (existing) return existing;

    try {
      const created = await this.carts.save(
        this.carts.create({
          user: Object.assign(new UserEntity(), { idUsuario: userId }),
          estado: 'activo',
        }),
      );
      created.items = [];
      return created;
    } catch (error: unknown) {
      if (!this.isDuplicateKey(error)) throw error;
      const racedCart = await this.carts.findOne({
        where: { user: { idUsuario: userId }, estado: 'activo' },
        relations: { items: { product: { category: true, brand: true } } },
      });
      if (racedCart) return racedCart;
      throw error;
    }
  }

  private async toCartView(cart: CartEntity) {
    const productIds = cart.items.map((item) => item.product.idProducto);
    const stock = await this.getSellableStock(productIds);
    const lines = cart.items.map((item) => {
      const unitPriceCents = moneyToCents(item.product.precio);
      return {
        idDetalleCarrito: item.idDetalleCarrito,
        idProducto: item.product.idProducto,
        nombre: item.product.nombre,
        imagenUrl: item.product.imagenUrl,
        precioUnitario: item.product.precio,
        requiereReceta: item.product.requiereReceta,
        cantidad: item.cantidad,
        subtotal: this.centsToMoney(unitPriceCents * item.cantidad),
        disponible: (stock.get(item.product.idProducto) ?? 0) >= item.cantidad,
      };
    });
    const totalCents = lines.reduce(
      (total, line) => total + moneyToCents(line.subtotal),
      0,
    );
    return {
      idCarrito: cart.idCarrito,
      items: lines,
      subtotal: this.centsToMoney(totalCents),
    };
  }

  private async sellableQuantity(idProducto: number): Promise<number> {
    const stock = await this.getSellableStock([idProducto]);
    return stock.get(idProducto) ?? 0;
  }

  private async getSellableStock(ids: number[]): Promise<Map<number, number>> {
    if (ids.length === 0) return new Map<number, number>();
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Costa_Rica',
    }).format(new Date());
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
    return new Map(
      rows.map((row) => [Number(row.idProducto), Number(row.cantidad)]),
    );
  }

  private centsToMoney(cents: number): string {
    return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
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
