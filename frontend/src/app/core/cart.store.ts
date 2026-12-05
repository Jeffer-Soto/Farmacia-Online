import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_URL, CartView } from './api';

@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly items = signal<CartView['items']>([]);
  readonly subtotal = signal('0.00');

  load(): Observable<CartView> {
    return this.http.get<CartView>(`${this.api}/cart`).pipe(tap((cart) => this.set(cart)));
  }

  add(idProducto: number, cantidad = 1): Observable<CartView> {
    return this.http.post<CartView>(`${this.api}/cart/items`, { idProducto, cantidad }).pipe(tap((cart) => this.set(cart)));
  }

  change(itemId: number, cantidad: number): Observable<CartView> {
    return this.http.patch<CartView>(`${this.api}/cart/items/${itemId}`, { cantidad }).pipe(tap((cart) => this.set(cart)));
  }

  remove(itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/cart/items/${itemId}`).pipe(tap(() => {
      this.items.update((items) => items.filter((item) => item.idDetalleCarrito !== itemId));
      this.recalculate();
    }));
  }

  clear(): void { this.items.set([]); this.subtotal.set('0.00'); }
  private set(cart: CartView): void { this.items.set(cart.items); this.subtotal.set(cart.subtotal); }
  private recalculate(): void {
    const cents = this.items().reduce((sum, item) => sum + Math.round(Number(item.precioUnitario) * 100) * item.cantidad, 0);
    this.subtotal.set(`${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`);
  }
}
