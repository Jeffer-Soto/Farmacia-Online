import { Component, computed, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { CartStore } from './core/cart.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartStore);
  protected readonly router = inject(Router);
  protected readonly itemCount = computed(() => this.cart.items().reduce((sum, item) => sum + item.cantidad, 0));

  constructor() {
    effect(() => {
      if (this.auth.user()) this.cart.load().subscribe({ error: () => this.cart.clear() });
      else this.cart.clear();
    });
  }

  protected logout(): void {
    if (!window.confirm('¿Confirmas que quieres cerrar sesión?')) return;
    this.auth.logout().subscribe({ complete: () => this.router.navigateByUrl('/') });
  }
}
