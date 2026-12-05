import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';

interface PendingPrescription { idReceta: number; idPedido: number; idCliente: number; cliente: string; archivoUrl: string; fechaEmision: string | null; fechaVencimiento: string | null }

@Component({
  standalone: true,
  template: `<div class="page-wrap"><div class="page-title"><span class="eyebrow">Atención farmacéutica</span><h1>Revisión de recetas</h1><p>Revisa las recetas adjuntas a pedidos y actualiza su estado.</p></div>@if(notice()){<div class="notice" [class.error-notice]="isError()">{{ notice() }}</div>}@if(loading()){<div class="loading-state">Cargando recetas pendientes...</div>}@else if(recipes().length){<div class="recipe-list">@for(recipe of recipes();track recipe.idReceta){<article class="recipe-card"><div class="recipe-heading"><span class="recipe-icon">Rx</span><div><b>Pedido #{{ recipe.idPedido }}</b><small>{{ recipe.cliente }} · Cliente #{{ recipe.idCliente }}</small></div><span class="status-pill status-warn">Pendiente</span></div><div class="recipe-dates"><span>Emisión: {{ recipe.fechaEmision || 'No indicada' }}</span><span>Vence: {{ recipe.fechaVencimiento || 'No indicada' }}</span></div><div class="file-placeholder"><span>▧</span><div><b>Archivo de receta</b><small>Almacenamiento privado aún no conectado</small></div><code>{{ recipe.archivoUrl }}</code></div><div class="review-actions"><button class="button button-outline reject" (click)="review(recipe, 'rechazada')">Rechazar</button><button class="button" (click)="review(recipe, 'aprobada')">Aprobar receta <span>→</span></button></div></article>}</div>}@else{<div class="empty-state"><div class="empty-icon">Rx</div><h2>No hay recetas pendientes</h2><p class="muted">Los pedidos que requieren validación aparecerán aquí.</p></div>}</div>`,
  styles: [`
    .recipe-list{display:grid;gap:13px}.recipe-card{padding:20px;border:1px solid var(--line);border-radius:15px;background:#fff}.recipe-heading{display:flex;align-items:center;gap:11px}.recipe-icon{display:grid;place-items:center;width:39px;height:39px;border-radius:12px;background:#e8f4eb;color:var(--green);font-weight:800}.recipe-heading>div{display:grid;gap:4px;flex:1}.recipe-heading b{font-size:.87rem}.recipe-heading small{font-size:.73rem;color:#819087}.recipe-dates{display:flex;gap:18px;margin:16px 0;color:#74857c;font-size:.77rem}.file-placeholder{display:flex;align-items:center;gap:10px;padding:12px;border-radius:10px;background:#f7f8f5;color:#8b9991}.file-placeholder>span{font-size:1.2rem}.file-placeholder>div{display:grid;gap:4px}.file-placeholder b{font-size:.78rem}.file-placeholder small{font-size:.68rem}.file-placeholder code{margin-left:auto;overflow:hidden;text-overflow:ellipsis;font-size:.68rem;max-width:220px}.review-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:16px}.reject{border-color:#d6a69b;color:#9e5f54}.reject:hover{background:#fff1ec;color:#9e5f54}@media(max-width:560px){.recipe-heading{flex-wrap:wrap}.recipe-heading .status-pill{margin-left:50px}.recipe-dates{flex-direction:column;gap:5px}.file-placeholder{flex-wrap:wrap}.file-placeholder code{max-width:100%;width:100%;margin-left:36px}.review-actions .button{flex:1;padding:10px}}
  `],
})
export class PrescriptionsPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly recipes = signal<PendingPrescription[]>([]);
  readonly loading = signal(true);
  readonly notice = signal('');
  readonly isError = signal(false);
  ngOnInit(): void { this.load(); }
  load(): void { this.loading.set(true); this.http.get<PendingPrescription[]>(`${this.api}/admin/orders/prescriptions/pending`).subscribe({ next: (items) => { this.recipes.set(items); this.loading.set(false); }, error: () => { this.loading.set(false); this.setNotice('No se pudieron cargar las recetas pendientes.', true); } }); }
  review(recipe: PendingPrescription, estado: 'aprobada' | 'rechazada'): void { const observaciones = estado === 'rechazada' ? window.prompt('Motivo de rechazo de la receta:')?.trim() : undefined; if (estado === 'rechazada' && (!observaciones || observaciones.length < 3)) return; this.http.patch(`${this.api}/admin/orders/${recipe.idPedido}/prescriptions/${recipe.idReceta}/review`, { estado, observaciones }).subscribe({ next: () => { this.setNotice(estado === 'aprobada' ? 'Receta aprobada; el pedido puede continuar.' : 'Receta rechazada; el pedido fue cancelado.', false); this.load(); }, error: (error: unknown) => this.setNotice(apiErrorMessage(error, 'No se pudo registrar la revisión.'), true) }); }
  private setNotice(value: string, error: boolean): void { this.notice.set(value); this.isError.set(error); setTimeout(() => this.notice.set(''), 4500); }
}
