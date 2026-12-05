import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartStore } from '../../core/cart.store';
import { money } from '../../core/api';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-wrap"><div class="page-title"><span class="eyebrow">Tu selección</span><h1>Mi carrito</h1><p>Revisa tus productos antes de continuar con el pedido.</p></div>
      @if (error()) { <div class="notice error-notice">{{ error() }}</div> }
      @if (loading()) { <div class="loading-state">Cargando carrito...</div> }
      @else if (cart.items().length) {
        <div class="cart-layout"><section class="cart-list">
          @for (item of cart.items(); track item.idDetalleCarrito) {
            <article class="cart-row"><div class="cart-product-art">@if (item.imagenUrl) { <img [src]="item.imagenUrl" [alt]="item.nombre"> } @else { <span>✳</span> }</div><div class="cart-product"><a [routerLink]="['/products', item.idProducto]">{{ item.nombre }}</a><span [class.stock-warning]="!item.disponible">{{ item.disponible ? 'Disponible' : 'Existencias insuficientes' }}</span></div>
              <div class="quantity"><button type="button" (click)="change(item.idDetalleCarrito, item.cantidad - 1)" [disabled]="busyId() === item.idDetalleCarrito">−</button><span>{{ item.cantidad }}</span><button type="button" (click)="change(item.idDetalleCarrito, item.cantidad + 1)" [disabled]="busyId() === item.idDetalleCarrito">+</button></div>
              <b class="cart-price">{{ formatMoney(item.subtotal) }}</b><button class="remove-item" type="button" (click)="remove(item.idDetalleCarrito)" aria-label="Quitar producto">×</button>
            </article>
          }
          <a class="continue-link" routerLink="/catalog">← Seguir explorando</a>
        </section><aside class="summary-card"><span class="summary-kicker">Resumen del pedido</span><h2>{{ cart.items().length }} {{ cart.items().length === 1 ? 'producto' : 'productos' }}</h2><div class="summary-line"><span>Subtotal</span><b>{{ formatMoney(cart.subtotal()) }}</b></div><div class="summary-line muted"><span>Envío</span><span>Se calcula al continuar</span></div><div class="summary-total"><span>Total estimado</span><b>{{ formatMoney(cart.subtotal()) }}</b></div><p class="summary-note">El precio y las existencias se validan de nuevo al confirmar el pedido.</p><a class="button checkout-button" routerLink="/checkout">Continuar al pago <span>→</span></a><div class="secure-note">▣ Pago simulado seguro</div></aside></div>
      } @else if (!loading()) { <div class="empty-state cart-empty"><div class="empty-icon">♧</div><h2>Tu carrito está esperando</h2><p class="muted">Explora el catálogo y agrega lo que necesitas.</p><a class="button" routerLink="/catalog">Ir al catálogo <span>→</span></a></div> }
    </div>
  `,
  styles: [`
    .cart-layout{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:30px;align-items:start}.cart-list{border:1px solid var(--line);border-radius:15px;background:#fff;padding:0 20px}.cart-row{display:grid;grid-template-columns:70px minmax(130px,1fr) 104px 90px 25px;gap:16px;align-items:center;padding:18px 0;border-bottom:1px solid #edf1ee}.cart-product-art{display:grid;place-items:center;width:70px;height:72px;overflow:hidden;border-radius:12px;background:#eef5ef;color:#4d9879;font-size:1.8rem}.cart-product-art img{width:100%;height:100%;object-fit:contain;padding:6px}.cart-product>a{display:block;font-size:.9rem;font-weight:700;line-height:1.4;color:#294e47}.cart-product>span{display:block;margin-top:7px;color:#5b986d;font-size:.72rem}.cart-product>span.stock-warning{color:#a45c4e}.quantity{display:flex;align-items:center;justify-content:center;gap:11px;padding:5px;border:1px solid var(--line);border-radius:9px}.quantity button{border:0;background:transparent;color:var(--green);font-size:1.1rem}.quantity span{min-width:12px;text-align:center;font-size:.86rem;font-weight:700}.cart-price{text-align:right;font-size:.91rem}.remove-item{border:0;background:transparent;color:#9aaba4;font-size:1.5rem}.remove-item:hover{color:#be6150}.continue-link{display:inline-block;margin:17px 0;color:var(--green);font-size:.85rem;font-weight:700}.summary-card{padding:23px;background:#fff;border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow)}.summary-kicker{font-size:.74rem;color:#7c8d86}.summary-card h2{margin:8px 0 22px;font-size:1.25rem}.summary-line,.summary-total{display:flex;justify-content:space-between;gap:12px;padding:12px 0;font-size:.86rem}.summary-line{border-bottom:1px solid #edf1ee}.summary-line b{color:#345c51}.summary-line.muted{font-size:.77rem}.summary-total{margin-top:5px;border-top:1px solid var(--line);font-weight:700}.summary-total b{font-size:1.1rem;color:#175848}.summary-note{margin:8px 0 17px;color:#87958f;font-size:.75rem;line-height:1.55}.checkout-button{width:100%;justify-content:space-between}.secure-note{text-align:center;margin-top:14px;color:#82928b;font-size:.74rem}.cart-empty{max-width:540px;margin:25px auto}.cart-empty .button{margin-top:8px}.cart-row:last-of-type{border-bottom:1px solid #edf1ee}@media(max-width:850px){.cart-layout{grid-template-columns:1fr}.summary-card{max-width:none}.cart-row{grid-template-columns:60px 1fr 96px 80px 22px;gap:11px}.cart-product-art{width:60px;height:62px}}@media(max-width:520px){.cart-list{padding:0 12px}.cart-row{grid-template-columns:54px minmax(0,1fr) 23px;gap:10px}.cart-product-art{grid-row:span 2;width:54px;height:56px}.cart-product{grid-column:2}.quantity{grid-column:2;grid-row:2;justify-self:start;width:104px}.cart-price{grid-column:3;grid-row:1;align-self:start;padding-top:4px;font-size:.8rem}.remove-item{grid-column:3;grid-row:2}.cart-product>span{font-size:.69rem}}
  `],
})
export class CartPage implements OnInit {
  readonly cart = inject(CartStore);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly busyId = signal<number | null>(null);
  readonly formatMoney = money;

  ngOnInit(): void { this.cart.load().subscribe({ next: () => this.loading.set(false), error: () => { this.loading.set(false); this.error.set('No pudimos cargar el carrito. Intenta de nuevo.'); } }); }

  change(id: number, cantidad: number): void {
    if (cantidad < 1) return this.remove(id);
    this.busyId.set(id);
    this.cart.change(id, cantidad).subscribe({ next: () => this.busyId.set(null), error: () => { this.busyId.set(null); this.error.set('No hay existencias suficientes para esa cantidad.'); } });
  }

  remove(id: number): void { this.busyId.set(id); this.cart.remove(id).subscribe({ next: () => this.busyId.set(null), error: () => { this.busyId.set(null); this.error.set('No se pudo quitar el artículo.'); } }); }
}
