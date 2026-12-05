import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { API_URL, CatalogLabel, Page, Product, money } from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-wrap"><div class="page-title admin-title"><div><span class="eyebrow">Administración</span><h1>Catálogo de productos</h1><p>Administra productos y organiza categorías y marcas.</p></div><button class="button" (click)="toggleForm()">{{ showForm() ? 'Cerrar formulario' : '+ Nuevo producto' }}</button></div>
      @if (notice()) { <div class="notice" [class.error-notice]="isError()">{{ notice() }}</div> }
      @if (showForm()) { <form class="form-card product-form" [formGroup]="form" (ngSubmit)="saveProduct()"><div><h2>{{ editingId() ? 'Editar producto' : 'Nuevo producto' }}</h2><p class="muted">Completa los datos básicos para administrar el catálogo.</p></div><div class="form-grid">
        <div class="field"><label>Código *</label><input formControlName="codigo" maxlength="50"></div><div class="field"><label>Nombre *</label><input formControlName="nombre" maxlength="150"></div>
        <div class="field"><label>Categoría *</label><select formControlName="idCategoria"><option value="">Selecciona</option>@for (category of categories(); track category.idCategoria) { <option [value]="category.idCategoria">{{ category.nombre }}</option> }</select></div>
        <div class="field"><label>Marca</label><select formControlName="idMarca"><option value="">Sin marca</option>@for (brand of brands(); track brand.idMarca) { <option [value]="brand.idMarca">{{ brand.nombre }}</option> }</select></div>
        <div class="field"><label>Precio (CRC) *</label><input type="number" min="0" step="0.01" formControlName="precio"></div><div class="field"><label>Mínimo de inventario</label><input type="number" min="0" formControlName="cantidadMinima"></div>
        <div class="field span-2"><label>Descripción</label><textarea rows="2" maxlength="4000" formControlName="descripcion"></textarea></div>
        <div class="field span-2"><label>URL de imagen</label><input formControlName="imagenUrl" maxlength="500" placeholder="https://..."></div>
        <label class="checkbox-row span-2"><input type="checkbox" formControlName="requiereReceta"> Este producto requiere receta médica</label>
        <button class="button span-2" [disabled]="form.invalid || saving()">{{ saving() ? 'Guardando...' : editingId() ? 'Guardar cambios' : 'Guardar producto' }} <span>→</span></button>
      </div></form> }
      <section class="catalog-management"><div class="section-heading"><div><h2>Productos activos</h2><p class="muted">{{ products().length }} de {{ total() }} productos mostrados</p></div><input class="search-box admin-search" placeholder="Buscar por nombre" (input)="search($event)"></div>
        @if (loading()) { <div class="loading-state">Cargando productos...</div> } @else if (products().length) { <div class="managed-products">@for (product of products(); track product.idProducto) { <article><span class="managed-product-mark">✧</span><div class="managed-product-info"><b>{{ product.nombre }}</b><small>{{ product.codigo }} · {{ product.categoria.nombre }} · {{ product.marca?.nombre || 'Sin marca' }}</small></div><b class="managed-price">{{ formatMoney(product.precio) }}</b><button class="text-button" (click)="edit(product)">Editar</button><button class="disable-button" (click)="disable(product)">Desactivar</button></article> }</div> } @else { <div class="empty-state"><h3>No hay productos</h3><p class="muted">Crea el primer producto para publicarlo en la tienda.</p></div> }
        <div class="pagination"><button [disabled]="page() <= 1" (click)="changePage(page() - 1)">Anterior</button><span>Página {{ page() }}</span><button [disabled]="products().length < 20" (click)="changePage(page() + 1)">Siguiente</button></div>
      </section>
      <section class="label-management"><div class="section-heading"><div><h2>Categorías y marcas</h2><p class="muted">Etiquetas disponibles para organizar el catálogo.</p></div></div><div class="label-grid"><div class="label-box"><h3>Categorías</h3><ul>@for (category of categories(); track category.idCategoria) { <li>{{ category.nombre }}</li> }</ul><form (submit)="createLabel($event, 'categories', categoryName)"><input class="search-box" placeholder="Nueva categoría" #categoryName><button class="button button-small" type="submit">Agregar</button></form></div><div class="label-box"><h3>Marcas</h3><ul>@for (brand of brands(); track brand.idMarca) { <li>{{ brand.nombre }}</li> }</ul><form (submit)="createLabel($event, 'brands', brandName)"><input class="search-box" placeholder="Nueva marca" #brandName><button class="button button-small" type="submit">Agregar</button></form></div></div></section>
    </div>
  `,
  styles: [`
    .admin-title{display:flex;align-items:end;justify-content:space-between;gap:15px}.admin-title h1{font-size:2.5rem;margin:10px 0 5px}.product-form{margin-bottom:25px}.product-form h2{margin-bottom:5px;font-size:1.2rem}.product-form p{margin:0;font-size:.82rem}.catalog-management{margin-top:25px}.admin-search{max-width:260px}.managed-products{border:1px solid var(--line);border-radius:14px;background:#fff;overflow:hidden}.managed-products article{display:flex;align-items:center;gap:13px;padding:12px 15px;border-bottom:1px solid #edf1ee}.managed-products article:last-child{border:0}.managed-product-mark{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;background:#ecf5ed;color:var(--green)}.managed-product-info{display:grid;gap:5px;flex:1;min-width:0}.managed-product-info b{font-size:.87rem}.managed-product-info small{color:#82918a;font-size:.72rem;overflow:hidden;text-overflow:ellipsis}.managed-price{font-size:.85rem;white-space:nowrap}.disable-button{border:0;background:transparent;color:#a66959;font-size:.75rem;font-weight:700}.label-management{margin-top:26px}.label-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}.label-box{padding:17px;border:1px solid var(--line);border-radius:14px;background:#fff}.label-box h3{margin:0;font-size:1rem}.label-box ul{display:flex;flex-wrap:wrap;gap:7px;padding:0;list-style:none;min-height:30px}.label-box li{padding:6px 9px;background:#eff6f0;color:#5e786b;border-radius:7px;font-size:.75rem}.label-box form{display:flex;gap:8px}.label-box .search-box{min-width:0}.label-box form .button{white-space:nowrap}.pagination{display:flex;justify-content:center;align-items:center;gap:16px;color:#71827b;font-size:.8rem}.pagination button{padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--green)}@media(max-width:620px){.admin-title{align-items:start;flex-direction:column}.admin-title h1{font-size:2rem}.admin-search{max-width:100%;width:100%}.section-heading{width:100%}.managed-products article{gap:8px;padding:11px 9px}.managed-price{font-size:.77rem}.disable-button{font-size:.68rem;padding:4px}.label-grid{grid-template-columns:1fr}.label-box form .button{padding:9px}}
  `],
})
export class AdminProductsPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(API_URL);
  readonly categories = signal<CatalogLabel[]>([]);
  readonly brands = signal<CatalogLabel[]>([]);
  readonly products = signal<Product[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly notice = signal('');
  readonly isError = signal(false);
  readonly formatMoney = money;
  private query = '';
  readonly form = this.fb.nonNullable.group({ codigo: ['', [Validators.required, Validators.maxLength(50)]], nombre: ['', [Validators.required, Validators.maxLength(150)]], idCategoria: ['', Validators.required], idMarca: [''], precio: [0, [Validators.required, Validators.min(0)]], cantidadMinima: [0, Validators.min(0)], descripcion: [''], imagenUrl: [''], requiereReceta: [false] });

  ngOnInit(): void { this.http.get<CatalogLabel[]>(`${this.api}/catalog/categories`).subscribe((rows) => this.categories.set(rows)); this.http.get<CatalogLabel[]>(`${this.api}/catalog/brands`).subscribe((rows) => this.brands.set(rows)); this.load(); }
  load(): void { let params = new HttpParams().set('page', this.page()).set('limit', 20); if (this.query) params = params.set('query', this.query); this.loading.set(true); this.http.get<Page<Product>>(`${this.api}/catalog/products`, { params }).subscribe({ next: (result) => { this.products.set(result.items); this.total.set(result.total); this.loading.set(false); }, error: () => { this.loading.set(false); this.setNotice('No se pudo cargar el catálogo.', true); } }); }
  search(event: Event): void { this.query = (event.target as HTMLInputElement).value.trim(); this.page.set(1); this.load(); }
  changePage(value: number): void { this.page.set(value); this.load(); }
  toggleForm(): void { if (this.showForm()) { this.showForm.set(false); this.editingId.set(null); return; } this.form.reset({ codigo: '', nombre: '', idCategoria: '', idMarca: '', precio: 0, cantidadMinima: 0, descripcion: '', imagenUrl: '', requiereReceta: false }); this.editingId.set(null); this.showForm.set(true); }
  edit(product: Product): void { this.editingId.set(product.idProducto); this.showForm.set(true); this.form.patchValue({ codigo: product.codigo, nombre: product.nombre, idCategoria: String(product.categoria.id), idMarca: product.marca ? String(product.marca.id) : '', precio: Number(product.precio), cantidadMinima: 0, descripcion: product.descripcion ?? '', imagenUrl: product.imagenUrl ?? '', requiereReceta: product.requiereReceta }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  saveProduct(): void { if (this.form.invalid) return; const v = this.form.getRawValue(); this.saving.set(true); const payload = { ...v, idCategoria: Number(v.idCategoria), idMarca: v.idMarca ? Number(v.idMarca) : null, descripcion: v.descripcion || null, imagenUrl: v.imagenUrl || null, precio: Number(v.precio), cantidadMinima: Number(v.cantidadMinima) }; const id = this.editingId(); const { cantidadMinima: _minimum, ...updatePayload } = payload; const request = id ? this.http.patch(`${this.api}/admin/catalog/products/${id}`, updatePayload) : this.http.post(`${this.api}/admin/catalog/products`, payload); request.subscribe({ next: () => { this.saving.set(false); this.showForm.set(false); this.editingId.set(null); this.form.reset({ codigo: '', nombre: '', idCategoria: '', idMarca: '', precio: 0, cantidadMinima: 0, descripcion: '', imagenUrl: '', requiereReceta: false }); this.setNotice(id ? 'Producto actualizado.' : 'Producto creado y publicado.', false); this.load(); }, error: (error: unknown) => { this.saving.set(false); this.setNotice(apiErrorMessage(error, 'No se pudo guardar el producto.'), true); } }); }
  disable(product: Product): void { if (!window.confirm(`¿Desactivar “${product.nombre}” del catálogo?`)) return; this.http.delete(`${this.api}/admin/catalog/products/${product.idProducto}`).subscribe({ next: () => { this.setNotice('Producto desactivado.', false); this.load(); }, error: () => this.setNotice('No se pudo desactivar el producto.', true) }); }
  createLabel(event: Event, resource: 'categories' | 'brands', input: HTMLInputElement): void { event.preventDefault(); const nombre = input.value.trim(); if (!nombre) return; this.http.post<CatalogLabel>(`${this.api}/admin/catalog/${resource}`, { nombre }).subscribe({ next: (label) => { (resource === 'categories' ? this.categories : this.brands).update((rows) => [...rows, label]); input.value = ''; this.setNotice('Etiqueta agregada.', false); }, error: (error: unknown) => this.setNotice(apiErrorMessage(error, 'No se pudo crear la categoría o marca.'), true) }); }
  private setNotice(value: string, error: boolean): void { this.notice.set(value); this.isError.set(error); setTimeout(() => this.notice.set(''), 4000); }
}
