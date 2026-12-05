import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { API_URL, Product, money } from '../../core/api';
import { CartStore } from '../../core/cart.store';
import { AuthService } from '../../core/auth.service';
import { cartAddErrorMessage } from '../../core/api-error';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-wrap">
      <a class="back-link" routerLink="/catalog">← Volver al catálogo</a>
      @if (loading()) { <div class="loading-state">Cargando producto...</div> }
      @else if (error()) { <div class="notice error-notice">{{ error() }}</div> }
      @else if (product(); as item) {
        <div class="detail-layout">
          <div class="detail-image" [class.no-photo]="!item.imagenUrl">
            @if (item.imagenUrl) { <img [src]="item.imagenUrl" [alt]="item.nombre"> }
            @else { <div class="detail-illustration"><span>✳</span><b>{{ item.nombre.slice(0, 1) }}</b></div> }
            @if (item.requiereReceta) { <span class="recipe-badge">Producto con receta</span> }
          </div>
          <section class="detail-copy"><span class="eyebrow">{{ item.categoria.nombre }}</span><h1>{{ item.nombre }}</h1><p class="brand-line">{{ item.marca?.nombre || 'Farmatica' }} · Código {{ item.codigo }}</p><div class="detail-price">{{ formatMoney(item.precio) }}</div>
            <div class="detail-stock" [class.stock-off]="!item.disponible"><i></i>{{ item.disponible ? 'Disponible para compra' : 'Agotado por el momento' }}</div>
            <p class="description">{{ item.descripcion || 'Un producto seleccionado por nuestro equipo para acompañar tu bienestar.' }}</p>
            @if (item.requiereReceta) { <div class="notice prescription-note">Este producto requiere receta médica. Podrás adjuntar la receta al confirmar tu pedido.</div> }
            <button class="button add-button" [disabled]="!item.disponible || adding()" (click)="add()">{{ adding() ? 'Agregando...' : 'Agregar al carrito' }} <span>＋</span></button>
            @if (notice()) { <div class="notice" [class.error-notice]="noticeIsError()">{{ notice() }}</div> }
            <div class="detail-assurances"><span>✓ Pago seguro</span><span>✓ Retiro o envío</span><span>✓ Atención farmacéutica</span></div>
          </section>
        </div>
      }
    </div>
  `,
  styles: [`
    .back-link{display:inline-block;margin-bottom:27px;color:#688078;font-size:.88rem;font-weight:600}.back-link:hover{color:var(--green)}.detail-layout{display:grid;grid-template-columns:1fr 1fr;gap:8%;align-items:center;padding:15px 0 45px}.detail-image{position:relative;display:grid;place-items:center;min-height:440px;border-radius:23px;background:#edf4ed;overflow:hidden}.detail-image img{width:100%;height:100%;max-height:510px;object-fit:contain;padding:34px}.detail-illustration{display:grid;place-items:center;position:relative;width:210px;height:250px;border-radius:40px 40px 55px 55px;background:linear-gradient(115deg,#fff,#dfede2);box-shadow:25px 30px 45px #385d4d23}.detail-illustration:before{content:'';position:absolute;top:-34px;width:100px;height:45px;border-radius:12px 12px 5px 5px;background:#4b9277}.detail-illustration span{color:#e78c6e;font-size:2.4rem}.detail-illustration b{font-size:2.2rem;color:#3e7861}.recipe-badge{position:absolute;left:18px;top:18px;padding:8px 12px;border-radius:22px;background:#fff1de;color:#90621f;font-size:.78rem;font-weight:700}.detail-copy h1{margin:13px 0 8px;font-size:clamp(2rem,4vw,3rem)}.brand-line{color:#84928e;font-size:.9rem}.detail-price{margin:25px 0 11px;font-family:Manrope,sans-serif;font-size:1.8rem;font-weight:800;color:#1d5549}.detail-stock{display:flex;align-items:center;gap:8px;color:#598e68;font-size:.85rem;font-weight:700}.detail-stock i{width:8px;height:8px;border-radius:50%;background:#70aa7a}.stock-off{color:#ab6d62}.stock-off i{background:#d38c7e}.description{margin:20px 0;color:#627a72}.prescription-note{margin:17px 0;font-size:.86rem}.add-button{min-width:220px;margin-top:10px}.add-button span{font-size:1.1rem}.detail-assurances{display:flex;flex-wrap:wrap;gap:12px;margin-top:27px;color:#72847d;font-size:.76rem}.detail-assurances span{padding-right:12px;border-right:1px solid var(--line)}.detail-assurances span:last-child{border:0}@media(max-width:760px){.detail-layout{grid-template-columns:1fr;gap:25px}.detail-image{min-height:290px}.detail-image img{max-height:330px}.detail-illustration{transform:scale(.78)}.detail-copy{padding:0 5px}}
  `],
})
export class ProductPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(API_URL);
  private readonly cart = inject(CartStore);
  private readonly auth = inject(AuthService);
  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly notice = signal('');
  readonly noticeIsError = signal(false);
  readonly adding = signal(false);
  readonly formatMoney = money;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.http.get<Product>(`${this.api}/catalog/products/${id}`).subscribe({ next: (product) => { this.product.set(product); this.loading.set(false); }, error: () => { this.error.set('No encontramos ese producto.'); this.loading.set(false); } });
  }

  add(): void {
    const product = this.product();
    if (!product) return;
    this.adding.set(true);
    this.cart.add(product.idProducto).subscribe({
      next: () => { this.notice.set('Producto agregado al carrito.'); this.noticeIsError.set(false); this.adding.set(false); },
      error: (error: unknown) => { this.notice.set(cartAddErrorMessage(error, this.auth.user()?.rol ?? null)); this.noticeIsError.set(true); this.adding.set(false); },
    });
  }
}
