import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';

@Component({
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `<div class="admin-shell"><aside class="admin-sidebar">@if (!isPharmacist()) { <div class="sidebar-label">OPERACIONES</div><a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }"><span>⌂</span> Resumen</a><a routerLink="/admin/products" routerLinkActive="active"><span>✧</span> Productos</a><a routerLink="/admin/inventory" routerLinkActive="active"><span>◉</span> Inventario</a><a routerLink="/admin/orders" routerLinkActive="active"><span>▤</span> Pedidos web</a><a routerLink="/admin/sales" routerLinkActive="active"><span>＄</span> Punto de venta</a><div class="sidebar-divider"></div><div class="sidebar-label">GESTIÓN</div> }<a routerLink="/admin/customers" routerLinkActive="active"><span>♙</span> Clientes</a>@if (!isPharmacist()) { <a routerLink="/admin/users" routerLinkActive="active"><span>♧</span> Usuarios</a><a routerLink="/admin/suppliers" routerLinkActive="active"><span>▦</span> Proveedores</a><a routerLink="/admin/reports" routerLinkActive="active"><span>⌁</span> Reportes</a> }</aside><section class="admin-content"><router-outlet /></section></div>`,
  styles: [`
    .admin-shell{display:grid;grid-template-columns:210px minmax(0,1fr);min-height:calc(100vh - 199px)}.admin-sidebar{position:sticky;top:78px;align-self:start;display:grid;gap:5px;height:fit-content;max-height:calc(100vh - 78px);overflow-y:auto;padding:27px 14px;background:#f1f5f0;border-right:1px solid var(--line)}.sidebar-label{padding:0 10px 10px;color:#91a097;font-size:.66rem;font-weight:800;letter-spacing:.13em}.admin-sidebar>a{display:flex;align-items:center;gap:11px;padding:11px 10px;border-radius:9px;color:#62776e;font-size:.84rem;font-weight:600}.admin-sidebar>a>span{font-size:1.05rem}.admin-sidebar>a:hover,.admin-sidebar>a.active{background:#dfede2;color:var(--green)}.sidebar-divider{height:1px;background:#dce5dc;margin:14px 5px 6px}.sidebar-hint{padding:0 9px;color:#91a097;font-size:.7rem;line-height:1.5}.admin-content{min-width:0}.admin-content>.page-wrap{width:min(1160px,calc(100% - 42px));padding-top:36px}@media(max-width:760px){.admin-shell{grid-template-columns:1fr;min-height:unset}.admin-sidebar{position:static;height:auto;max-height:none;display:flex;align-items:center;overflow:auto;padding:10px 14px;border:0;border-bottom:1px solid var(--line)}.sidebar-label,.sidebar-divider,.sidebar-hint{display:none}.admin-sidebar>a{flex:0 0 auto;padding:9px;font-size:.76rem}.admin-content>.page-wrap{width:calc(100% - 28px);padding-top:27px}}
  `],
})
export class AdminLayoutComponent {
  private readonly auth = inject(AuthService);
  isPharmacist(): boolean { return this.auth.user()?.rol === 'Farmaceutico'; }
}
