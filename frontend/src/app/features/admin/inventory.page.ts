import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { API_URL, Page, Product } from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';

interface Lot { idLote: number; idProducto: number; producto: string; numeroLote: string; fechaVencimiento: string; cantidadInicial: number; cantidadDisponible: number }
interface Alert { idProducto: number; producto: string; cantidadMinima: number; cantidadVendible: number; cantidadVencida: number }

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <div class="page-wrap"><div class="page-title admin-title"><div><span class="eyebrow">Administración</span><h1>Inventario y lotes</h1><p>Controla existencias, lotes y productos próximos a agotarse.</p></div><button class="button" (click)="showLotForm.set(!showLotForm())">{{ showLotForm() ? 'Cerrar formulario' : '+ Recibir lote' }}</button></div>
      @if (notice()) { <div class="notice" [class.error-notice]="isError()">{{ notice() }}</div> }
      @if (showLotForm()) { <form class="form-card lot-form" [formGroup]="lotForm" (ngSubmit)="receiveLot()"><div><h2>Ingreso de lote</h2><p class="muted">La recepción registra las unidades en el historial.</p></div><div class="form-grid"><div class="field"><label>Producto *</label><select formControlName="idProducto"><option value="">Selecciona</option>@for (product of products(); track product.idProducto) { <option [value]="product.idProducto">{{ product.nombre }}</option> }</select></div><div class="field"><label>Número de lote *</label><input formControlName="numeroLote" maxlength="80"></div><div class="field"><label>Fecha de vencimiento *</label><input type="date" formControlName="fechaVencimiento"></div><div class="field"><label>Unidades recibidas *</label><input type="number" min="1" formControlName="cantidadInicial"></div><button class="button span-2" [disabled]="lotForm.invalid || saving()">{{ saving() ? 'Registrando...' : 'Registrar recepción' }}</button></div></form> }
      <div class="inventory-summary"><article><span>Productos bajo mínimo</span><b>{{ alerts().length }}</b><small>Requieren revisión</small></article><article><span>Lotes registrados</span><b>{{ total() }}</b><small>Incluye lotes vencidos</small></article><article><span>Vista</span><b>FEFO</b><small>Primero vence, primero sale</small></article></div>
      <section class="inventory-section"><div class="section-heading"><div><h2>Alertas de existencias</h2><p class="muted">Productos cuya disponibilidad está en el mínimo o por debajo.</p></div><button class="button button-small button-outline" (click)="loadAlerts()">Actualizar</button></div>
        @if (alerts().length) { <div class="alert-list">@for (alert of alerts(); track alert.idProducto) { <article><span class="alert-icon">!</span><div><b>{{ alert.producto }}</b><small>Mínimo {{ alert.cantidadMinima }} · {{ alert.cantidadVencida }} unidades vencidas</small></div><span class="alert-stock">{{ alert.cantidadVendible }} disponibles</span></article> }</div> }
        @else { <div class="notice success-notice">No hay alertas de stock en este momento.</div> }
      </section>
      <section class="inventory-section"><div class="section-heading"><div><h2>Existencias por lote</h2><p class="muted">Los lotes se muestran por fecha de vencimiento.</p></div><input class="search-box lot-filter" placeholder="Filtrar por producto" (input)="filter($event)"></div>
        @if (loading()) { <div class="loading-state">Cargando lotes...</div> } @else if (visibleLots().length) { <div class="table-wrap"><table><thead><tr><th>Producto</th><th>Lote</th><th>Vence</th><th>Inicial</th><th>Disponible</th><th>Ajuste</th></tr></thead><tbody>@for (lot of visibleLots(); track lot.idLote) { <tr><td>{{ lot.producto }}</td><td>{{ lot.numeroLote }}</td><td>{{ lot.fechaVencimiento | date:'mediumDate' }}</td><td>{{ lot.cantidadInicial }}</td><td><b>{{ lot.cantidadDisponible }}</b></td><td><button class="text-button" (click)="openAdjustment(lot)">Ajustar</button></td></tr> }</tbody></table></div> }
        @else { <div class="empty-state"><h3>No hay lotes para mostrar</h3><p class="muted">Registra una recepción para comenzar el seguimiento.</p></div> }
        <div class="pagination"><button (click)="changePage(page() - 1)" [disabled]="page() <= 1">Anterior</button><span>Página {{ page() }}</span><button (click)="changePage(page() + 1)" [disabled]="lots().length < 25">Siguiente</button></div>
      </section>
      @if (adjustingLot(); as lot) { <div class="dialog-backdrop"><form class="adjust-dialog form-card" [formGroup]="adjustForm" (ngSubmit)="adjust()"><button class="dialog-close" type="button" (click)="adjustingLot.set(null)">×</button><span class="eyebrow">Lote #{{ lot.idLote }}</span><h2>Ajuste de inventario</h2><p>{{ lot.producto }} · {{ lot.cantidadDisponible }} disponibles</p><div class="field"><label>Variación de unidades *</label><input type="number" formControlName="cantidadDelta" placeholder="Ej. 5 o -2"></div><div class="field"><label>Motivo</label><select formControlName="motivo"><option value="ajuste">Ajuste de conteo</option><option value="merma">Merma o daño</option></select></div><div class="field"><label>Justificación *</label><textarea rows="2" maxlength="250" formControlName="justificacion"></textarea></div><button class="button" [disabled]="adjustForm.invalid || saving()">Guardar movimiento</button></form></div> }
    </div>
  `,
  styles: [`
    .admin-title{display:flex;align-items:end;justify-content:space-between;gap:15px}.admin-title h1{font-size:2.5rem;margin:10px 0 5px}.inventory-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:13px;margin:22px 0 30px}.inventory-summary article{display:grid;gap:6px;padding:16px;border:1px solid var(--line);border-radius:13px;background:#fff}.inventory-summary span,.inventory-summary small{font-size:.75rem;color:#798a82}.inventory-summary b{font:800 1.5rem Manrope,sans-serif;color:#285748}.inventory-section{margin-top:27px}.alert-list{display:grid;gap:9px}.alert-list article{display:flex;align-items:center;gap:12px;padding:13px;border:1px solid #f0e2cb;border-radius:12px;background:#fffaf0}.alert-icon{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#fae6c6;color:#a66a1c;font-weight:800}.alert-list article>div{display:grid;gap:4px;flex:1}.alert-list b{font-size:.84rem}.alert-list small{color:#8f8d7e;font-size:.72rem}.alert-stock{font-weight:700;color:#9b671e;font-size:.79rem}.lot-filter{max-width:250px}.pagination{display:flex;align-items:center;justify-content:center;gap:14px;padding:17px;color:#73847c;font-size:.8rem}.pagination button{padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--green)}.dialog-backdrop{position:fixed;z-index:50;inset:0;display:grid;place-items:center;padding:20px;background:#173b3970}.adjust-dialog{position:relative;width:min(440px,100%)}.adjust-dialog h2{margin:9px 0}.adjust-dialog p{margin-bottom:16px;color:#788880;font-size:.85rem}.dialog-close{position:absolute;right:18px;top:12px;border:0;background:transparent;color:#87978f;font-size:1.6rem}.adjust-dialog .button{width:100%}@media(max-width:650px){.admin-title{align-items:start;flex-direction:column}.admin-title h1{font-size:2rem}.inventory-summary{gap:7px}.inventory-summary article{padding:11px}.inventory-summary span,.inventory-summary small{font-size:.66rem}.inventory-summary b{font-size:1.2rem}.lot-filter{max-width:100%;width:100%}.alert-list article{flex-wrap:wrap}.alert-stock{margin-left:42px}}
  `],
})
export class AdminInventoryPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(API_URL);
  readonly lots = signal<Lot[]>([]);
  readonly alerts = signal<Alert[]>([]);
  readonly products = signal<Product[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showLotForm = signal(false);
  readonly adjustingLot = signal<Lot | null>(null);
  readonly notice = signal('');
  readonly isError = signal(false);
  private filterText = '';
  readonly lotForm = this.fb.nonNullable.group({ idProducto: ['', Validators.required], numeroLote: ['', [Validators.required, Validators.maxLength(80)]], fechaVencimiento: ['', Validators.required], cantidadInicial: [1, [Validators.required, Validators.min(1)]] });
  readonly adjustForm = this.fb.nonNullable.group({ cantidadDelta: [1, [Validators.required, Validators.min(-100000)]], motivo: ['ajuste', Validators.required], justificacion: ['', [Validators.required, Validators.maxLength(250)]] });

  ngOnInit(): void { this.http.get<Page<Product>>(`${this.api}/catalog/products?limit=50`).subscribe((data) => this.products.set(data.items)); this.loadAlerts(); this.load(); }
  load(): void { const params = new HttpParams().set('page', this.page()).set('limit', 25); this.loading.set(true); this.http.get<Page<Lot>>(`${this.api}/admin/inventory/lots`, { params }).subscribe({ next: (data) => { this.lots.set(data.items); this.total.set(data.total); this.loading.set(false); }, error: () => { this.loading.set(false); this.setNotice('No se pudo cargar el inventario.', true); } }); }
  loadAlerts(): void { this.http.get<Alert[]>(`${this.api}/admin/inventory/alerts`).subscribe({ next: (items) => this.alerts.set(items), error: () => this.setNotice('No se pudieron cargar las alertas.', true) }); }
  visibleLots(): Lot[] { return this.lots().filter((lot) => !this.filterText || lot.producto.toLowerCase().includes(this.filterText)); }
  filter(event: Event): void { this.filterText = (event.target as HTMLInputElement).value.trim().toLowerCase(); }
  changePage(page: number): void { this.page.set(page); this.load(); }
  receiveLot(): void { if (this.lotForm.invalid) return; const v = this.lotForm.getRawValue(); this.saving.set(true); this.http.post(`${this.api}/admin/inventory/lots`, { ...v, idProducto: Number(v.idProducto), cantidadInicial: Number(v.cantidadInicial) }).subscribe({ next: () => { this.saving.set(false); this.showLotForm.set(false); this.lotForm.reset({ idProducto: '', numeroLote: '', fechaVencimiento: '', cantidadInicial: 1 }); this.setNotice('Lote recibido y registrado.', false); this.load(); this.loadAlerts(); }, error: (error: unknown) => { this.saving.set(false); this.setNotice(apiErrorMessage(error, 'No se pudo registrar el lote.'), true); } }); }
  openAdjustment(lot: Lot): void { this.adjustingLot.set(lot); this.adjustForm.reset({ cantidadDelta: 1, motivo: 'ajuste', justificacion: '' }); }
  adjust(): void { const lot = this.adjustingLot(); if (!lot || this.adjustForm.invalid) return; this.saving.set(true); this.http.post(`${this.api}/admin/inventory/adjustments`, { ...this.adjustForm.getRawValue(), idLote: lot.idLote, cantidadDelta: Number(this.adjustForm.controls.cantidadDelta.value) }).subscribe({ next: () => { this.saving.set(false); this.adjustingLot.set(null); this.setNotice('Movimiento de inventario registrado.', false); this.load(); this.loadAlerts(); }, error: (error: unknown) => { this.saving.set(false); this.setNotice(apiErrorMessage(error, 'El ajuste no se pudo aplicar.'), true); } }); }
  private setNotice(message: string, error: boolean): void { this.notice.set(message); this.isError.set(error); setTimeout(() => this.notice.set(''), 4500); }
}
