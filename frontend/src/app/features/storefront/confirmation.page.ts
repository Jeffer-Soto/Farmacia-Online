import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { API_URL, OrderView, money } from '../../core/api';

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="page-wrap confirmation-wrap">
      @if (loading()) { <div class="loading-state">Cargando confirmación...</div> }
      @else if (error()) { <div class="empty-state"><div class="empty-icon">!</div><h2>No encontramos este pedido</h2><p class="muted">Revisa tus pedidos o vuelve a la tienda.</p><a class="button" routerLink="/account/orders">Mis pedidos</a></div> }
      @else if (order(); as item) {
        <div class="confirmation-card"><div class="check-mark">✓</div><span class="eyebrow">Pedido confirmado</span><h1>¡Gracias por tu compra!</h1><p class="confirmation-copy">Recibimos tu pedido y ya está en proceso. Te compartimos el resumen para que puedas darle seguimiento.</p><div class="order-number"><span>Número de pedido</span><b>#{{ item.idPedido }}</b><small>{{ item.fechaPedido | date:'medium' }}</small></div>
          @if (item.estado === 'pendiente_validacion') { <div class="notice prescription-alert"><b>Validación de receta pendiente</b><br>La farmacia revisará la receta antes de preparar el pedido. Esta integración aún requiere habilitar la carga privada del archivo.</div> }
          <div class="confirmed-items"><h2>Resumen</h2>@for (line of item.detalle; track line.idDetallePedido) { <div><span>{{ line.cantidad }} × {{ line.nombre }}</span><b>{{ formatMoney(line.subtotal) }}</b></div> }</div><div class="confirmed-total"><span>Total del pedido</span><b>{{ formatMoney(item.total) }}</b></div><div class="next-step"><span>Estado actual</span><b class="status-pill">{{ status(item.estado) }}</b></div>
          <div class="confirmation-actions"><a class="button" routerLink="/account/orders">Seguir mi pedido <span>→</span></a><a class="button button-outline" routerLink="/catalog">Volver al catálogo</a></div>
        </div>
      }
    </div>
  `,
  styles: [`
    .confirmation-wrap{max-width:760px;padding-top:55px}.confirmation-card{padding:38px 48px;border:1px solid var(--line);border-radius:22px;background:white;box-shadow:var(--shadow);text-align:center}.check-mark{display:grid;place-items:center;width:64px;height:64px;margin:0 auto 20px;border-radius:50%;background:#e4f3e9;color:#3a9971;font-size:1.8rem}.confirmation-card h1{margin:12px 0;font-size:2.3rem}.confirmation-copy{max-width:500px;margin:0 auto 25px;color:#71827b}.order-number{display:grid;gap:5px;padding:16px;background:#f5f8f4;border-radius:12px}.order-number span,.order-number small{font-size:.77rem;color:#7d8c84}.order-number b{font-family:Manrope,sans-serif;font-size:1.4rem;color:#235a4c}.prescription-alert{text-align:left;margin-top:16px;font-size:.83rem;line-height:1.5}.confirmed-items{margin-top:25px;text-align:left}.confirmed-items h2{font-size:1.15rem}.confirmed-items>div,.confirmed-total,.next-step{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #edf1ee;text-align:left;font-size:.86rem}.confirmed-items b,.confirmed-total b{color:#315a4d}.confirmed-total{padding:15px 0;font-weight:700;border-bottom:0}.confirmed-total b{font-size:1.1rem}.next-step{align-items:center;border:0}.confirmation-actions{display:flex;justify-content:center;gap:10px;margin-top:23px}.confirmation-actions .button{font-size:.86rem}@media(max-width:600px){.confirmation-card{padding:27px 18px}.confirmation-card h1{font-size:1.8rem}.confirmation-actions{flex-direction:column}.confirmation-actions .button{width:100%}}
  `],
})
export class ConfirmationPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(API_URL);
  readonly order = signal<OrderView | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly formatMoney = money;

  ngOnInit(): void { const id = Number(this.route.snapshot.paramMap.get('id')); this.http.get<OrderView>(`${this.api}/orders/${id}`).subscribe({ next: (order) => { this.order.set(order); this.loading.set(false); }, error: () => { this.error.set(true); this.loading.set(false); } }); }
  status(value: string): string { return ({ pendiente_validacion: 'Validando receta', pendiente_pago: 'Pendiente de pago', pagado: 'Pagado', preparando: 'En preparación', listo_retiro: 'Listo para retirar', enviado: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado' } as Record<string, string>)[value] ?? value; }
}
