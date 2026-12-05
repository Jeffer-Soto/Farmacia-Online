import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { API_URL, OrderView, Page, Product } from '../../core/api';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-wrap"><div class="admin-welcome"><div><span class="eyebrow">Operación Farmatica</span><h1>Panel de trabajo</h1><p>Una vista rápida de lo que sucede hoy en la farmacia.</p></div><div class="welcome-date">CENTRO DE OPERACIONES <b>CR · FARMATICA</b></div></div>
      @if (error()) { <div class="notice error-notice">Algunas tarjetas no se pudieron cargar porque la API no está disponible.</div> }
      <div class="metric-grid"><a routerLink="/admin/orders" class="metric-card metric-green"><span class="metric-icon">▤</span><span>Pedidos recibidos</span><b>{{ ordersCount() }}</b><small>Ver y actualizar pedidos →</small></a><a routerLink="/admin/inventory" class="metric-card metric-peach"><span class="metric-icon">◉</span><span>Alertas de inventario</span><b>{{ alertCount() }}</b><small>Revisar existencias →</small></a><a routerLink="/admin/products" class="metric-card metric-blue"><span class="metric-icon">✧</span><span>Productos visibles</span><b>{{ productCount() }}</b><small>Administrar catálogo →</small></a></div>
      <div class="admin-home-grid"><section class="admin-panel"><div class="panel-heading"><div><h2>Accesos rápidos</h2><p>Continúa con una tarea operativa.</p></div></div><div class="quick-actions"><a routerLink="/admin/products"><span>✧</span><b>Catálogo de productos</b><small>Productos, categorías y marcas</small><i>→</i></a><a routerLink="/admin/inventory"><span>◉</span><b>Inventario y lotes</b><small>Existencias y vencimientos</small><i>→</i></a><a routerLink="/admin/orders"><span>▤</span><b>Preparación de pedidos</b><small>Consulta y avanza estados</small><i>→</i></a><a routerLink="/admin/sales"><span>＄</span><b>Punto de venta</b><small>Registrar venta presencial</small><i>→</i></a></div></section>
        <section class="admin-panel"><div class="panel-heading"><div><h2>Más herramientas</h2><p>Accesos a gestión y análisis.</p></div></div><div class="quick-actions"><a routerLink="/admin/customers"><span>♙</span><b>Clientes</b><small>Búsqueda y estado de cuentas</small><i>→</i></a><a routerLink="/admin/suppliers"><span>▦</span><b>Proveedores</b><small>Directorio y productos asociados</small><i>→</i></a><a routerLink="/admin/reports"><span>⌁</span><b>Reportes</b><small>Ventas e inventario</small><i>→</i></a></div></section></div>
    </div>
  `,
  styles: [`
    .admin-welcome{display:flex;justify-content:space-between;align-items:end;margin-bottom:28px}.admin-welcome h1{margin:12px 0 5px;font-size:2.7rem}.admin-welcome p{margin:0;color:var(--muted)}.welcome-date{display:grid;gap:6px;text-align:right;color:#82948b;font-size:.68rem;letter-spacing:.1em}.welcome-date b{color:#316b58;font-size:.82rem;letter-spacing:.04em}.metric-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:15px;margin-bottom:24px}.metric-card{position:relative;display:flex;flex-direction:column;gap:7px;padding:20px;border:1px solid transparent;border-radius:15px;overflow:hidden}.metric-green{background:#e8f4eb;border-color:#d7e9dc}.metric-peach{background:#fbede4;border-color:#f3dfd2}.metric-blue{background:#e9eff8;border-color:#dce5f1}.metric-icon{position:absolute;top:17px;right:18px;font-size:1.4rem;opacity:.6}.metric-card>span:nth-child(2){font-size:.82rem;color:#60756d}.metric-card>b{font-family:Manrope,sans-serif;font-size:2rem;color:#204e42}.metric-card>small{font-size:.75rem;color:#73877c}.admin-home-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:20px}.admin-panel{padding:22px;border:1px solid var(--line);border-radius:16px;background:#fff}.panel-heading h2{margin:0 0 5px;font-size:1.15rem}.panel-heading p{margin:0;color:#85948c;font-size:.8rem}.quick-actions{display:grid;margin-top:16px}.quick-actions a{display:grid;grid-template-columns:38px 1fr 20px;column-gap:12px;align-items:center;padding:14px 0;border-bottom:1px solid #edf1ee}.quick-actions a:last-child{border:0}.quick-actions a>span{grid-row:span 2;display:grid;place-items:center;width:37px;height:37px;border-radius:12px;background:#e8f4ec;color:var(--green)}.quick-actions b{font-size:.84rem}.quick-actions small{grid-column:2;color:#899790;font-size:.73rem}.quick-actions i{grid-column:3;grid-row:1 / span 2;color:var(--green);font-style:normal}.pending-modules{margin-top:12px}.pending-modules>div{display:flex;align-items:center;gap:10px;padding:13px 0;border-bottom:1px solid #edf1ee}.pending-modules>div>span:first-child{color:#638a78}.pending-modules p{display:grid;gap:4px;margin:0;flex:1}.pending-modules b{font-size:.8rem}.pending-modules small{color:#899790;font-size:.7rem}.module-state{padding:5px 7px;border-radius:8px;background:#f4f5f2;color:#8a948e;font-size:.63rem;white-space:nowrap}@media(max-width:850px){.admin-home-grid{grid-template-columns:1fr}.metric-grid{grid-template-columns:1fr 1fr}.metric-card:last-child{grid-column:span 2}}@media(max-width:520px){.admin-welcome{align-items:start;flex-direction:column;gap:13px}.admin-welcome h1{font-size:2.1rem}.welcome-date{text-align:left}.metric-grid{gap:9px}.metric-card{padding:14px}.metric-card>b{font-size:1.7rem}.admin-panel{padding:17px}}
  `],
})
export class AdminHomePage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly ordersCount = signal('—');
  readonly alertCount = signal('—');
  readonly productCount = signal('—');
  readonly error = signal(false);

  ngOnInit(): void {
    this.http.get<Page<OrderView>>(`${this.api}/admin/orders?limit=1`).subscribe({ next: (data) => this.ordersCount.set(String(data.total)), error: () => this.error.set(true) });
    this.http.get<unknown[]>(`${this.api}/admin/inventory/alerts`).subscribe({ next: (data) => this.alertCount.set(String(data.length)), error: () => this.error.set(true) });
    this.http.get<Page<Product>>(`${this.api}/catalog/products?limit=1`).subscribe({ next: (data) => this.productCount.set(String(data.total)), error: () => this.error.set(true) });
  }
}
