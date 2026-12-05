import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { API_URL, OrderView, Page, money } from '../../core/api';

@Component({
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="page-wrap"><div class="page-title"><span class="eyebrow">Tu historial</span><h1>Mis pedidos</h1><p>Consulta el estado y detalle de tus compras.</p></div>
      @if (notice()) { <div class="notice" [class.error-notice]="notice().startsWith('No')" [class.success-notice]="!notice().startsWith('No')">{{ notice() }}</div> }
      @if (error()) { <div class="notice error-notice">No pudimos cargar los pedidos. <button class="text-button" (click)="load()">Intentar de nuevo</button></div> }
      @if (loading()) { <div class="loading-state">Cargando tus pedidos...</div> }
      @else if (orders().length) { <div class="order-list">@for (order of orders(); track order.idPedido) { <article class="order-card"><div class="order-top"><span class="order-id">Pedido #{{ order.idPedido }}</span><span [class]="'status-pill ' + statusClass(order.estado)">{{ status(order.estado) }}</span></div><div class="order-meta"><span>{{ order.fechaPedido | date:'mediumDate' }}</span><span>{{ order.detalle.length }} {{ order.detalle.length === 1 ? 'artículo' : 'artículos' }}</span><b>{{ formatMoney(order.total) }}</b></div><div class="order-products">@for (line of order.detalle; track line.idDetallePedido) { <span>{{ line.cantidad }} × {{ line.nombre }}</span> }</div><div class="order-bottom"><span>{{ order.entrega?.metodo === 'envio_domicilio' ? 'Envío a domicilio' : 'Retiro en sucursal' }}</span><a class="text-button" [routerLink]="['/orders', order.idPedido, 'confirmation']">Ver detalle →</a></div>@if (canCancel(order.estado)) { <button class="cancel-order" (click)="cancel(order.idPedido)">Cancelar pedido</button> }</article> }</div> }
      @else if (!loading()) { <div class="empty-state"><div class="empty-icon">▤</div><h2>Aún no tienes pedidos</h2><p class="muted">Cuando completes tu primera compra, podrás consultarla aquí.</p><a class="button" routerLink="/catalog">Explorar catálogo</a></div> }
    </div>
  `,
  styles: [`
    .order-list{display:grid;gap:13px}.order-card{padding:19px 21px;border:1px solid var(--line);border-radius:15px;background:#fff}.order-top,.order-meta,.order-bottom{display:flex;align-items:center;justify-content:space-between;gap:14px}.order-id{font-weight:800;color:#244f46}.order-meta{justify-content:flex-start;margin-top:13px;color:#819089;font-size:.8rem}.order-meta b{margin-left:auto;color:#245b4c;font-size:.95rem}.order-products{display:flex;flex-wrap:wrap;gap:7px;margin:15px 0}.order-products span{padding:6px 9px;border-radius:7px;background:#f3f7f3;color:#5f746b;font-size:.75rem}.order-bottom{border-top:1px solid #edf1ee;padding-top:12px;color:#77877f;font-size:.78rem}.order-bottom .text-button{font-size:.82rem}.cancel-order{margin-top:12px;border:0;background:transparent;color:#a55e4f;font-size:.76rem;font-weight:700}.cancel-order:hover{text-decoration:underline}.status-pill{white-space:nowrap}.empty-state{max-width:520px;margin:12px auto}@media(max-width:520px){.order-card{padding:15px}.order-meta{flex-wrap:wrap;gap:7px}.order-meta b{margin-left:0;width:100%}.order-top{align-items:flex-start}}
  `],
})
export class OrdersPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly orders = signal<OrderView[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly notice = signal('');
  readonly formatMoney = money;

  ngOnInit(): void { this.load(); }
  load(): void { this.loading.set(true); this.error.set(false); this.http.get<Page<OrderView>>(`${this.api}/orders/mine`).subscribe({ next: (page) => { this.orders.set(page.items); this.loading.set(false); }, error: () => { this.error.set(true); this.loading.set(false); } }); }
  status(value: string): string { return ({ pendiente_validacion: 'Validando receta', pendiente_pago: 'Pendiente de pago', pagado: 'Pagado', preparando: 'En preparación', listo_retiro: 'Listo para retirar', enviado: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado' } as Record<string, string>)[value] ?? value; }
  statusClass(value: string): string { return value === 'cancelado' ? 'status-danger' : ['pendiente_validacion', 'pendiente_pago'].includes(value) ? 'status-warn' : value === 'entregado' ? 'status-muted' : ''; }
  canCancel(value: string): boolean { return ['pendiente_validacion', 'pendiente_pago', 'pagado'].includes(value); }
  cancel(id: number): void { const motivo = window.prompt('Motivo de cancelación (mínimo 3 caracteres):')?.trim(); if (!motivo || motivo.length < 3) return; this.http.post(`${this.api}/orders/${id}/cancel`, { motivo }).subscribe({ next: () => { this.notice.set('Pedido cancelado.'); this.load(); }, error: () => this.notice.set('No se pudo cancelar este pedido. Puede haber avanzado a otro estado.') }); }
}
