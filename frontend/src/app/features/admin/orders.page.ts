import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API_URL, OrderView, Page, money } from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';

interface StaffOrder extends OrderView { cliente?: { idUsuario: number; nombre: string; apellidos: string } }

@Component({
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="page-wrap"><div class="page-title"><span class="eyebrow">Administración</span><h1>Pedidos recibidos</h1><p>Consulta, prepara y actualiza los pedidos de la tienda en línea.</p></div>
      @if (notice()) { <div class="notice" [class.error-notice]="isError()">{{ notice() }}</div> }
      <div class="order-controls"><label class="field"><span>Filtrar por estado</span><select (change)="filterStatus($event)"><option value="">Todos los estados</option>@for (status of statuses; track status.value) { <option [value]="status.value">{{ status.label }}</option> }</select></label><span>{{ total() }} pedidos</span></div>
      @if (loading()) { <div class="loading-state">Cargando pedidos...</div> }
      @else if (orders().length) { <div class="staff-orders">@for (order of orders(); track order.idPedido) { <article class="staff-order"><div class="staff-order-heading"><div><span class="staff-order-id">Pedido #{{ order.idPedido }}</span><small>{{ order.fechaPedido | date:'medium' }}</small></div><span [class]="'status-pill ' + statusClass(order.estado)">{{ statusLabel(order.estado) }}</span></div><div class="staff-customer"><span class="avatar">{{ order.cliente?.nombre?.charAt(0) || 'C' }}</span><span><b>{{ order.cliente?.nombre || 'Cliente' }} {{ order.cliente?.apellidos || '' }}</b><small>{{ order.entrega?.metodo === 'envio_domicilio' ? 'Envío a domicilio' : 'Retiro en sucursal' }}</small></span></div><div class="staff-items">@for (line of order.detalle; track line.idDetallePedido) { <div><span>{{ line.cantidad }} × {{ line.nombre }}</span><b>{{ formatMoney(line.subtotal) }}</b></div> }</div><div class="staff-total"><span>Total · {{ order.pago[0]?.metodo || 'Pago pendiente' }}</span><b>{{ formatMoney(order.total) }}</b></div>
          @if (nextStatuses(order).length) { <label class="field status-action"><span>Avanzar pedido</span><select (change)="updateStatus(order.idPedido, $event)"><option value="">Seleccionar estado</option>@for (status of nextStatuses(order); track status.value) { <option [value]="status.value">{{ status.label }}</option> }</select></label> }
          @if (canCancel(order.estado)) { <button class="cancel-action" (click)="cancel(order.idPedido)">Cancelar pedido</button> }
        </article> }</div><div class="pagination"><button [disabled]="page() <= 1" (click)="changePage(page() - 1)">Anterior</button><span>Página {{ page() }}</span><button [disabled]="orders().length < 25" (click)="changePage(page() + 1)">Siguiente</button></div> }
      @else { <div class="empty-state"><div class="empty-icon">▤</div><h2>No hay pedidos con este estado</h2><p class="muted">Prueba otro filtro o revisa más tarde.</p></div> }
    </div>
  `,
  styles: [`
    .order-controls{display:flex;align-items:end;justify-content:space-between;margin-bottom:16px;color:#7b8b84;font-size:.8rem}.order-controls .field{width:230px}.order-controls select,.status-action select{padding:10px;border:1px solid var(--line);border-radius:9px;background:#fff;color:#49635a}.staff-orders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.staff-order{padding:18px;border:1px solid var(--line);border-radius:15px;background:#fff}.staff-order-heading{display:flex;justify-content:space-between;align-items:center;gap:10px}.staff-order-heading>div{display:grid;gap:5px}.staff-order-id{font-weight:800;color:#245347}.staff-order-heading small{color:#86948e;font-size:.72rem}.staff-customer{display:flex;align-items:center;gap:9px;margin:15px 0;padding:10px;border-radius:10px;background:#f6f8f5}.staff-customer>span:last-child{display:grid;gap:4px}.staff-customer b{font-size:.8rem}.staff-customer small{font-size:.7rem;color:#83918a}.staff-items{display:grid;gap:8px}.staff-items div,.staff-total{display:flex;justify-content:space-between;gap:12px;font-size:.79rem;color:#687a73}.staff-items b,.staff-total b{color:#315b4d}.staff-total{padding:12px 0;margin-top:7px;border-top:1px solid #edf1ee;font-weight:700}.status-action{margin-top:8px}.status-action span{font-size:.72rem}.status-action select{width:100%;padding:8px}.cancel-action{margin-top:12px;border:0;background:transparent;color:#a35f50;font-size:.77rem;font-weight:700}.cancel-action:hover{text-decoration:underline}.pagination{display:flex;justify-content:center;align-items:center;gap:15px;padding:22px;color:#74857c;font-size:.8rem}.pagination button{padding:8px 11px;border:1px solid var(--line);border-radius:8px;background:white;color:var(--green)}@media(max-width:760px){.staff-orders{grid-template-columns:1fr}}@media(max-width:500px){.order-controls{align-items:start;flex-direction:column}.order-controls .field{width:100%}}
  `],
})
export class AdminOrdersPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly orders = signal<StaffOrder[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly notice = signal('');
  readonly isError = signal(false);
  private filter = '';
  readonly formatMoney = money;
  readonly statuses = [
    { value: 'pendiente_validacion', label: 'Pendiente de receta' }, { value: 'pendiente_pago', label: 'Pendiente de pago' }, { value: 'pagado', label: 'Pagado' }, { value: 'preparando', label: 'En preparación' }, { value: 'listo_retiro', label: 'Listo para retirar' }, { value: 'enviado', label: 'En camino' }, { value: 'entregado', label: 'Entregado' }, { value: 'cancelado', label: 'Cancelado' },
  ];

  ngOnInit(): void { this.load(); }
  load(): void { const params = new URLSearchParams({ page: String(this.page()), limit: '25', ...(this.filter ? { estado: this.filter } : {}) }); this.loading.set(true); this.http.get<Page<StaffOrder>>(`${this.api}/admin/orders?${params}`).subscribe({ next: (result) => { this.orders.set(result.items); this.total.set(result.total); this.loading.set(false); }, error: () => { this.loading.set(false); this.setNotice('No se pudieron cargar los pedidos.', true); } }); }
  filterStatus(event: Event): void { this.filter = (event.target as HTMLSelectElement).value; this.page.set(1); this.load(); }
  changePage(page: number): void { this.page.set(page); this.load(); }
  statusLabel(value: string): string { return this.statuses.find((item) => item.value === value)?.label ?? value; }
  statusClass(value: string): string { return value === 'cancelado' ? 'status-danger' : ['pendiente_validacion', 'pendiente_pago'].includes(value) ? 'status-warn' : value === 'entregado' ? 'status-muted' : ''; }
  canCancel(value: string): boolean { return ['pendiente_validacion', 'pendiente_pago', 'pagado', 'preparando', 'listo_retiro'].includes(value); }
  nextStatuses(order: StaffOrder): Array<{ value: string; label: string }> { const map: Record<string, string[]> = { pendiente_pago: ['pagado', 'preparando'], pagado: ['preparando'], preparando: [order.entrega?.metodo === 'retiro_sucursal' ? 'listo_retiro' : 'enviado'], listo_retiro: ['entregado'], enviado: ['entregado'] }; return (map[order.estado] ?? []).map((value) => this.statuses.find((status) => status.value === value)!).filter(Boolean); }
  updateStatus(id: number, event: Event): void { const estado = (event.target as HTMLSelectElement).value; if (!estado) return; this.http.patch(`${this.api}/admin/orders/${id}/status`, { estado }).subscribe({ next: () => { this.setNotice('Estado del pedido actualizado.', false); this.load(); }, error: (error: unknown) => this.setNotice(apiErrorMessage(error, 'No se pudo actualizar el pedido.'), true) }); }
  cancel(id: number): void { const motivo = window.prompt('Motivo de cancelación (mínimo 3 caracteres):')?.trim(); if (!motivo || motivo.length < 3) return; this.http.post(`${this.api}/admin/orders/${id}/cancel`, { motivo }).subscribe({ next: () => { this.setNotice('Pedido cancelado y existencias restauradas.', false); this.load(); }, error: (error: unknown) => this.setNotice(apiErrorMessage(error, 'No se pudo cancelar el pedido.'), true) }); }
  private setNotice(message: string, error: boolean): void { this.notice.set(message); this.isError.set(error); setTimeout(() => this.notice.set(''), 4500); }
}
