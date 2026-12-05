import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { API_URL, Address, CartView, OrderView, money } from '../../core/api';
import { CartStore } from '../../core/cart.store';
import { apiErrorMessage } from '../../core/api-error';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-wrap"><div class="page-title"><span class="eyebrow">Un paso más</span><h1>Confirma tu pedido</h1><p>Elige cómo deseas recibirlo y la forma de pago.</p></div>
      @if (error()) { <div class="notice error-notice">{{ error() }}</div> }
      @if (loading()) { <div class="loading-state">Preparando tu pedido...</div> }
      @else if (!cartEmpty()) {
        <form [formGroup]="form" (ngSubmit)="submit()" class="checkout-layout">
          <div class="checkout-fields"><section class="checkout-section"><div class="step-heading"><span>01</span><div><h2>Entrega</h2><p>¿Cómo quieres recibir tu pedido?</p></div></div>
            <div class="choice-grid"><label class="choice-card" [class.choice-active]="form.controls.metodoEntrega.value === 'retiro_sucursal'"><input type="radio" formControlName="metodoEntrega" value="retiro_sucursal"><span class="choice-icon">⌂</span><span><b>Retirar en sucursal</b><small>Recoge tu pedido en farmacia.</small></span></label><label class="choice-card" [class.choice-active]="form.controls.metodoEntrega.value === 'envio_domicilio'"><input type="radio" formControlName="metodoEntrega" value="envio_domicilio"><span class="choice-icon">⌖</span><span><b>Envío a domicilio</b><small>Lo llevamos a tu dirección.</small></span></label></div>
            @if (form.controls.metodoEntrega.value === 'envio_domicilio') {
              <div class="address-select field"><label for="address">Dirección de entrega</label><select id="address" formControlName="idDireccion"><option value="">Selecciona una dirección</option>@for (address of addresses(); track address.idDireccion) { <option [value]="address.idDireccion">{{ address.direccionExacta }}, {{ address.distrito }}, {{ address.canton }}</option> }</select>
                @if (!addresses().length) { <small>No tienes direcciones guardadas. <a routerLink="/account/addresses">Agrega una dirección</a></small> }
              </div>
            }
          </section>
          <section class="checkout-section"><div class="step-heading"><span>02</span><div><h2>Pago</h2><p>Esta etapa utiliza métodos de pago simulados.</p></div></div>
            <div class="field"><label for="payment">Método de pago</label><select id="payment" formControlName="metodoPago"><option value="tarjeta_simulada">Tarjeta (simulada)</option><option value="sinpe_simulado">SINPE Móvil (simulado)</option><option value="contra_entrega">Pago contra entrega</option><option value="pago_sucursal">Pago en sucursal</option></select></div>
          </section>
          <section class="checkout-section"><div class="step-heading"><span>03</span><div><h2>Notas</h2><p>Cuéntanos algún detalle útil para preparar tu pedido.</p></div></div><div class="field"><label for="notes">Observaciones <span class="muted">(opcional)</span></label><textarea id="notes" rows="3" maxlength="500" formControlName="observaciones" placeholder="Instrucciones adicionales"></textarea></div></section>
          </div>
          <aside class="summary-card"><span class="summary-kicker">Resumen</span><h2>{{ cart.items().length }} {{ cart.items().length === 1 ? 'producto' : 'productos' }}</h2><div class="checkout-items">@for (item of cart.items(); track item.idDetalleCarrito) { <div><span>{{ item.cantidad }} × {{ item.nombre }}</span><b>{{ formatMoney(item.subtotal) }}</b></div> }</div><div class="summary-line"><span>Subtotal</span><b>{{ formatMoney(cart.subtotal()) }}</b></div><div class="summary-line muted"><span>Envío</span><span>₡0,00</span></div><div class="summary-total"><span>Total</span><b>{{ formatMoney(cart.subtotal()) }}</b></div>
            @if (cart.items().some(needsPrescription)) { <div class="notice prescription-hint">Tu pedido incluye productos con receta. La farmacia la validará antes de prepararlo.</div> }
            <button class="button checkout-button" type="submit" [disabled]="form.invalid || busy() || cart.items().some(outOfStock)">{{ busy() ? 'Procesando pedido...' : 'Confirmar pedido' }} <span>→</span></button><small class="checkout-terms">Al confirmar, verificaremos existencias y precios actuales.</small>
          </aside>
        </form>
      } @else if (!loading()) { <div class="empty-state"><div class="empty-icon">♧</div><h2>Tu carrito está vacío</h2><p class="muted">Agrega productos antes de confirmar el pedido.</p><a class="button" routerLink="/catalog">Ir al catálogo</a></div> }
    </div>
  `,
  styles: [`
    .checkout-layout{display:grid;grid-template-columns:minmax(0,1fr) 330px;align-items:start;gap:28px}.checkout-fields{display:grid;gap:16px}.checkout-section{padding:23px;border:1px solid var(--line);border-radius:15px;background:#fff}.step-heading{display:flex;align-items:center;gap:13px;margin-bottom:19px}.step-heading>span{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:#e9f4ed;color:var(--green);font-size:.76rem;font-weight:800}.step-heading h2{margin:0 0 4px;font-size:1.1rem}.step-heading p{margin:0;color:#84928c;font-size:.8rem}.choice-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.choice-card{position:relative;display:flex;align-items:center;gap:12px;padding:15px;border:1px solid var(--line);border-radius:12px;cursor:pointer}.choice-card input{position:absolute;opacity:0}.choice-card.choice-active{border-color:#57a78e;background:#f2f9f3;box-shadow:0 0 0 2px #57a78e18}.choice-icon{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:#e5f2e9;color:var(--green);font-size:1.3rem}.choice-card b,.choice-card small{display:block}.choice-card b{font-size:.84rem}.choice-card small{margin-top:4px;color:#7d8b85;font-size:.73rem}.address-select{margin-top:16px}.address-select small{color:#778981;font-size:.78rem}.address-select a{color:var(--green);font-weight:700}.checkout-items{display:grid;gap:10px;padding:0 0 14px;border-bottom:1px solid var(--line)}.checkout-items div{display:flex;justify-content:space-between;gap:12px;color:#667a73;font-size:.75rem}.checkout-items div span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.checkout-items b{color:#345a50}.prescription-hint{margin:15px 0 5px;font-size:.76rem}.checkout-terms{display:block;text-align:center;margin-top:12px;color:#84928d;font-size:.7rem}.summary-card{position:sticky;top:98px}.summary-card h2{font-size:1.2rem}.summary-line,.summary-total{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #edf1ee;font-size:.85rem}.summary-total{font-weight:700;border-top:1px solid var(--line);border-bottom:0;margin-top:5px}.summary-total b{font-size:1.1rem;color:#175848}.checkout-button{width:100%;justify-content:space-between;margin-top:16px}.checkout-button span{font-size:1.05rem}@media(max-width:850px){.checkout-layout{grid-template-columns:1fr}.summary-card{position:static;order:-1}.choice-grid{grid-template-columns:1fr 1fr}}@media(max-width:520px){.checkout-section{padding:17px}.choice-grid{grid-template-columns:1fr}}
  `],
})
export class CheckoutPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  private readonly router = inject(Router);
  readonly cart = inject(CartStore);
  readonly addresses = signal<Address[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly cartEmpty = signal(false);
  readonly formatMoney = money;
  readonly form = this.fb.nonNullable.group({ metodoEntrega: ['retiro_sucursal', Validators.required], idDireccion: [''], metodoPago: ['tarjeta_simulada', Validators.required], observaciones: ['', Validators.maxLength(500)] });
  readonly needsPrescription = (item: CartView['items'][number]) => item.requiereReceta;
  readonly outOfStock = (item: CartView['items'][number]) => !item.disponible;

  ngOnInit(): void {
    this.http.get<Address[]>(`${this.api}/addresses`).subscribe({ next: (items) => this.addresses.set(items), error: () => this.addresses.set([]) });
    this.cart.load().subscribe({ next: (cart) => { this.cartEmpty.set(cart.items.length === 0); this.loading.set(false); }, error: () => { this.loading.set(false); this.error.set('No pudimos cargar el carrito.'); } });
  }

  submit(): void {
    if (this.form.invalid || this.busy()) return;
    const value = this.form.getRawValue();
    if (value.metodoEntrega === 'envio_domicilio' && !value.idDireccion) { this.error.set('Selecciona la dirección de entrega.'); return; }
    this.busy.set(true); this.error.set('');
    const payload = { metodoEntrega: value.metodoEntrega, metodoPago: value.metodoPago, observaciones: value.observaciones || undefined, ...(value.metodoEntrega === 'envio_domicilio' ? { idDireccion: Number(value.idDireccion) } : {}) };
    this.http.post<OrderView>(`${this.api}/orders/checkout`, payload).subscribe({
      next: (order) => { this.cart.clear(); this.router.navigate(['/orders', order.idPedido, 'confirmation']); },
      error: (error: unknown) => { this.error.set(apiErrorMessage(error, 'No se pudo confirmar el pedido. Verifica las existencias e inténtalo de nuevo.')); this.busy.set(false); },
    });
  }
}
