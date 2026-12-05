import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { API_URL, CatalogLabel, Page, Product, money } from '../../core/api';
import { CartStore } from '../../core/cart.store';
import { AuthService } from '../../core/auth.service';
import { cartAddErrorMessage } from '../../core/api-error';

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow">Cuidarte empieza aquí</span>
        <h1>Bienestar para<br><em>todos tus días.</em></h1>
        <p>Encuentra lo que necesitas para sentirte bien. Productos confiables, atención cercana y compra sencilla.</p>
        <a class="button" href="#productos">Explorar productos <span>↓</span></a>
        <div class="hero-trust"><span>✓</span> Compra segura <i></i><span>✓</span> Atención farmacéutica</div>
      </div>
      <div class="hero-art" aria-label="Ilustración de bienestar">
        <div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div>
        <div class="sun-shape"></div><div class="leaf leaf-a"></div><div class="leaf leaf-b"></div>
        <div class="medicine-bottle"><div class="bottle-cap"></div><div class="bottle-label"><b>+</b><span>cuidarte<br>bien</span></div></div>
        <div class="vitamin-pill pill-a"></div><div class="vitamin-pill pill-b"></div>
        <span class="art-note note-a">cuidado<br>diario</span><span class="art-note note-b">bienestar<br>natural</span>
      </div>
      <div class="hero-stamp"><b>Tu salud</b><span>es nuestra<br>prioridad</span><i>✳</i></div>
    </section>

    <section class="benefits page-wrap">
      <div><span class="benefit-icon">✦</span><span><b>Productos confiables</b><small>Calidad para cuidarte</small></span></div>
      <div><span class="benefit-icon">⌂</span><span><b>Retira o recibe</b><small>Elige cómo te conviene</small></span></div>
      <div><span class="benefit-icon">♡</span><span><b>Atención cercana</b><small>Estamos para ayudarte</small></span></div>
    </section>

    <section id="productos" class="page-wrap catalog-section">
      <div class="section-heading"><div><span class="eyebrow">Nuestra selección</span><h2>Encuentra lo que buscas</h2><p class="muted">Explora el catálogo de Farmatica.</p></div>
        <form class="search-form" (ngSubmit)="search()"><span>⌕</span><input name="query" [(ngModel)]="query" placeholder="Buscar productos..." aria-label="Buscar productos"><button type="submit" aria-label="Buscar">→</button></form>
      </div>
      <div class="catalog-layout">
        <aside class="filters"><b class="filter-title">Categorías</b>
          <button [class.selected]="!categoryId" (click)="chooseCategory(null)">Todas <span>›</span></button>
          @for (category of categories(); track category.idCategoria) {
            <button [class.selected]="categoryId === category.idCategoria" (click)="chooseCategory(category.idCategoria ?? null)">{{ category.nombre }} <span>›</span></button>
          }
          <div class="filter-divider"></div><b class="filter-title">Disponibilidad</b>
          <label class="availability-toggle"><input type="checkbox" [(ngModel)]="availableOnly" name="availableOnly" (change)="search()"><span>Solo disponibles</span></label>
        </aside>
        <div class="results-area">
          <div class="results-top"><span>{{ total() }} productos</span><select aria-label="Ordenar productos" (change)="setSort($event)"><option value="name">Nombre: A a Z</option><option value="price-low">Precio: menor a mayor</option><option value="price-high">Precio: mayor a menor</option></select></div>
          @if (error()) { <div class="notice error-notice">{{ error() }} <button class="text-button" (click)="loadProducts()">Intentar de nuevo</button></div> }
          @if (loading()) { <div class="product-grid loading-grid" aria-label="Cargando productos" aria-busy="true">@for (skeleton of [1, 2, 3, 4, 5, 6]; track skeleton) { <div class="skeleton-card"><div class="skeleton-image"></div><div class="skeleton-lines"><i></i><i></i><i></i><b></b></div></div> }</div> }
          @else if (products().length) {
            <div class="product-grid">
              @for (product of products(); track product.idProducto) {
                <article class="product-card">
                  <a [routerLink]="['/products', product.idProducto]" class="product-image" [class.no-image]="!product.imagenUrl">
                    @if (product.imagenUrl) { <img [src]="product.imagenUrl" [alt]="product.nombre" loading="lazy"> }
                    @else { <span class="product-illustration" [class]="'product-illustration tone-' + (product.idProducto % 4)"><i>✳</i><b>{{ product.nombre.slice(0, 1) }}</b></span> }
                    @if (product.requiereReceta) { <span class="recipe-badge">Con receta</span> }
                  </a>
                  <div class="product-info"><span class="product-category">{{ product.categoria.nombre }}</span><a class="product-name" [routerLink]="['/products', product.idProducto]">{{ product.nombre }}</a><span class="product-brand">{{ product.marca?.nombre || 'Farmatica' }}</span>
                    <div class="product-bottom"><b>{{ formatMoney(product.precio) }}</b><button type="button" [disabled]="!product.disponible || addingId() === product.idProducto" (click)="add(product)" [attr.aria-label]="'Agregar ' + product.nombre">{{ addingId() === product.idProducto ? '…' : '+' }}</button></div>
                    <span class="availability" [class.out-of-stock]="!product.disponible"><i></i>{{ product.disponible ? 'Disponible' : 'Agotado' }}</span>
                  </div>
                </article>
              }
            </div>
            @if (totalPages() > 1) { <div class="pagination"><button [disabled]="page() <= 1" (click)="changePage(page() - 1)">Anterior</button><span>Página {{ page() }} de {{ totalPages() }}</span><button [disabled]="page() >= totalPages()" (click)="changePage(page() + 1)">Siguiente</button></div> }
          } @else if (!loading()) { <div class="empty-state"><div class="empty-icon">⌕</div><h3>No encontramos productos</h3><p class="muted">Prueba con otra búsqueda o categoría.</p><button class="button button-outline" (click)="resetFilters()">Ver todo el catálogo</button></div> }
          @if (notice()) { <div class="toast">{{ notice() }}</div> }
        </div>
      </div>
    </section>
    <section class="care-banner page-wrap"><div><span class="eyebrow">Estamos para ayudarte</span><h2>¿Tienes dudas sobre<br>un producto?</h2><p>Consulta con nuestro equipo farmacéutico antes de elegir.</p></div><span class="care-icon">✚</span><a class="button button-outline" routerLink="/login">Habla con nosotros <b>↗</b></a></section>
  `,})
export class CatalogPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  private readonly cart = inject(CartStore);
  private readonly auth = inject(AuthService);
  readonly categories = signal<CatalogLabel[]>([]);
  readonly products = signal<Product[]>([]);
  query = '';
  availableOnly = false;
  get categoryId(): number | null { return this.selectedCategory; }
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly notice = signal('');
  readonly addingId = signal<number | null>(null);
  private selectedCategory: number | null = null;
  private sortBy = 'name';
  readonly formatMoney = money;

  ngOnInit(): void {
    this.http.get<CatalogLabel[]>(`${this.api}/catalog/categories`).subscribe({ next: (items) => this.categories.set(items), error: () => this.categories.set([]) });
    this.loadProducts();
  }

  search(): void { this.page.set(1); this.loadProducts(); }
  chooseCategory(id: number | null): void { this.selectedCategory = id; this.page.set(1); this.loadProducts(); }
  changePage(page: number): void { this.page.set(page); this.loadProducts(); }
  setSort(event: Event): void { this.sortBy = (event.target as HTMLSelectElement).value; this.sortProducts(); }
  resetFilters(): void { this.query = ''; this.selectedCategory = null; this.availableOnly = false; this.page.set(1); this.loadProducts(); }

  loadProducts(): void {
    let params = new HttpParams().set('page', this.page()).set('limit', 12);
    if (this.query.trim()) params = params.set('query', this.query.trim());
    if (this.selectedCategory) params = params.set('categoryId', this.selectedCategory);
    if (this.availableOnly) params = params.set('available', true);
    this.loading.set(true); this.error.set('');
    this.http.get<Page<Product>>(`${this.api}/catalog/products`, { params }).subscribe({
      next: (result) => { this.products.set(result.items); this.total.set(result.total); this.totalPages.set(result.totalPages ?? 1); this.loading.set(false); this.sortProducts(); },
      error: () => { this.error.set('No pudimos conectar con el catálogo. Revisa que la API esté iniciada.'); this.loading.set(false); },
    });
  }

  add(product: Product): void {
    this.addingId.set(product.idProducto);
    this.cart.add(product.idProducto).subscribe({
      next: () => { this.notice.set(`${product.nombre} se agregó al carrito.`); this.addingId.set(null); setTimeout(() => this.notice.set(''), 2800); },
      error: (error: unknown) => { this.notice.set(cartAddErrorMessage(error, this.auth.user()?.rol ?? null)); this.addingId.set(null); setTimeout(() => this.notice.set(''), 5000); },
    });
  }

  private sortProducts(): void {
    this.products.update((items) => [...items].sort((a, b) => this.sortBy === 'price-low' ? Number(a.precio) - Number(b.precio) : this.sortBy === 'price-high' ? Number(b.precio) - Number(a.precio) : a.nombre.localeCompare(b.nombre)));
  }
}
