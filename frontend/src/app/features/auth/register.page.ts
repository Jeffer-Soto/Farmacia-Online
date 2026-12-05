import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { apiErrorMessage } from '../../core/api-error';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="register-wrap page-wrap"><a routerLink="/catalog" class="back-link">← Volver a la tienda</a><div class="register-layout"><section class="register-intro"><span class="eyebrow">Tu cuenta Farmatica</span><h1>Compra con más<br><em>tranquilidad.</em></h1><p>Crea tu cuenta para guardar tus datos, consultar tus pedidos y hacer tus compras en pocos pasos.</p><div class="register-points"><span>✓ Sigue el estado de tus pedidos</span><span>✓ Guarda tus direcciones</span><span>✓ Compra en cualquier momento</span></div><div class="register-shape">✳</div></section>
      <section class="register-form form-card"><div><h2>Crear cuenta</h2><p class="muted">Los campos con * son necesarios.</p></div>
        @if (error()) { <div class="notice error-notice">{{ error() }}</div> }
        <form [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
          <div class="field"><label for="nombre">Nombre *</label><input id="nombre" formControlName="nombre" autocomplete="given-name" placeholder="Tu nombre"><small class="field-error">@if (form.controls.nombre.touched && form.controls.nombre.invalid) { Escribe tu nombre. }</small></div>
          <div class="field"><label for="apellidos">Apellidos *</label><input id="apellidos" formControlName="apellidos" autocomplete="family-name" placeholder="Tus apellidos"><small class="field-error">@if (form.controls.apellidos.touched && form.controls.apellidos.invalid) { Escribe tus apellidos. }</small></div>
          <div class="field span-2"><label for="correo">Correo electrónico *</label><input id="correo" type="email" formControlName="correo" autocomplete="email" placeholder="nombre@correo.com"><small class="field-error">@if (form.controls.correo.touched && form.controls.correo.invalid) { Ingresa un correo válido. }</small></div>
          <div class="field span-2"><label for="telefono">Teléfono <span class="muted">(opcional)</span></label><input id="telefono" formControlName="telefono" autocomplete="tel" placeholder="8888 8888"></div>
          <div class="field span-2"><label for="password">Contraseña *</label><input id="password" type="password" formControlName="password" autocomplete="new-password" placeholder="Al menos 12 caracteres"><small class="field-error">@if (form.controls.password.touched && form.controls.password.invalid) { Usa al menos 12 caracteres. }</small></div>
          <button class="button span-2" type="submit" [disabled]="form.invalid || busy()">{{ busy() ? 'Creando cuenta...' : 'Crear mi cuenta' }} <span>→</span></button>
        </form><div class="auth-switch">¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a></div>
      </section></div></div>
  `,
  styles: [`
    .register-wrap{padding-top:25px}.back-link{display:inline-block;margin-bottom:25px;color:#688078;font-size:.84rem;font-weight:600}.register-layout{display:grid;grid-template-columns:.8fr 1.2fr;gap:7%;align-items:center;max-width:1000px;margin:0 auto}.register-intro{position:relative;padding:32px 5px}.register-intro h1{margin:17px 0;font-size:clamp(2.4rem,5vw,3.6rem)}.register-intro h1 em{font-style:normal;color:var(--green)}.register-intro p{max-width:390px;color:#687e75}.register-points{display:grid;gap:13px;margin-top:27px;color:#507065;font-size:.88rem}.register-points span:first-letter{color:var(--green)}.register-shape{position:absolute;right:12px;top:-25px;display:grid;place-items:center;width:90px;height:90px;border-radius:28px;background:#f3c09e;color:white;font-size:2rem;transform:rotate(13deg)}.register-form{padding:32px}.register-form h2{margin-bottom:6px}.register-form p{font-size:.85rem}.register-form .button{justify-self:stretch}.register-form .button span{margin-left:auto}.auth-switch{margin-top:20px;text-align:center;color:#74847d;font-size:.86rem}.auth-switch a{color:var(--green);font-weight:700}@media(max-width:800px){.register-layout{grid-template-columns:1fr;gap:8px}.register-intro{padding:20px 3px}.register-intro h1{font-size:2.4rem}.register-shape{width:60px;height:60px;font-size:1.3rem;right:8px;top:20px}.register-form{padding:24px}}
  `],
})
export class RegisterPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', [Validators.required, Validators.maxLength(100)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    telefono: ['', [Validators.pattern(/^[0-9+() -]{7,20}$/)]],
    password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
  });
  readonly error = signal('');
  readonly busy = signal(false);

  submit(): void {
    this.error.set(''); this.busy.set(true);
    const value = this.form.getRawValue();
    this.auth.register({ ...value, telefono: value.telefono || undefined }).subscribe({
      next: () => this.auth.signIn(value.correo, value.password).subscribe({
        next: () => this.router.navigate(['/catalog']),
        error: () => {
          this.busy.set(false);
          this.router.navigate(['/login'], { queryParams: { registered: '1' } });
        },
      }),
      error: (error: unknown) => { this.error.set(apiErrorMessage(error, 'No pudimos crear la cuenta. Revisa tus datos e intenta de nuevo.')); this.busy.set(false); },
    });
  }
}
