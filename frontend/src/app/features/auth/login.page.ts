import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { apiErrorMessage } from '../../core/api-error';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page"><div class="auth-art"><div class="auth-art-inner"><div class="auth-flower">✳</div><span class="eyebrow">Farmatica contigo</span><h2>Un espacio para<br>sentirte bien.</h2><p>Ingresa para continuar tu compra y dar seguimiento a tus pedidos.</p><div class="auth-art-bottom"><span>Farmacia en línea</span><b>CR · 01</b></div></div></div>
      <section class="auth-panel"><a routerLink="/catalog" class="back-link">← Volver a la tienda</a><div class="auth-heading"><span class="eyebrow">Qué gusto verte</span><h1>Inicia sesión</h1><p>Usa tu correo y contraseña para ingresar a tu cuenta.</p></div>
        @if (registered()) { <div class="notice success-notice">Tu cuenta está lista. Inicia sesión para continuar.</div> }
        @if (error()) { <div class="notice error-notice">{{ error() }}</div> }
        <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
          <div class="field"><label for="email">Correo electrónico</label><input id="email" type="email" formControlName="correo" autocomplete="email" placeholder="nombre@correo.com"><small class="field-error">@if (form.controls.correo.touched && form.controls.correo.invalid) { Ingresa un correo válido. }</small></div>
          <div class="field"><label for="password">Contraseña</label><div class="password-wrap"><input id="password" [type]="showPassword() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" placeholder="Tu contraseña"><button type="button" (click)="showPassword.set(!showPassword())" [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'">{{ showPassword() ? 'Ocultar' : 'Ver' }}</button></div><small class="field-error">@if (form.controls.password.touched && form.controls.password.invalid) { Escribe tu contraseña. }</small></div>
          <button class="button submit-button" type="submit" [disabled]="form.invalid || busy()">{{ busy() ? 'Ingresando...' : 'Ingresar a mi cuenta' }} <span>→</span></button>
        </form><div class="auth-switch">¿Aún no tienes cuenta? <a routerLink="/register">Crear una cuenta</a></div><div class="auth-privacy">🔒 Tus datos se mantienen protegidos.</div>
      </section>
    </div>
  `,
  styles: [`
    .auth-page{width:min(1060px,calc(100% - 40px));min-height:620px;margin:42px auto 65px;display:grid;grid-template-columns:.88fr 1fr;border-radius:24px;overflow:hidden;background:#fff;box-shadow:var(--shadow);border:1px solid var(--line)}.auth-art{position:relative;overflow:hidden;background:#dceee2;padding:45px}.auth-art:before,.auth-art:after{content:'';position:absolute;border:1px solid #9dc7aa88;border-radius:50%;width:410px;height:410px;left:-190px;bottom:-180px}.auth-art:after{width:310px;height:310px;left:-140px;bottom:-130px}.auth-art-inner{position:relative;z-index:1;height:100%;display:flex;flex-direction:column;justify-content:center}.auth-flower{display:grid;place-items:center;width:66px;height:66px;margin-bottom:36px;border-radius:22px;background:#f4bd9e;color:#fff;font-size:2rem;transform:rotate(-10deg)}.auth-art h2{margin:16px 0;font-size:2.3rem;color:#1c5146}.auth-art p{max-width:300px;color:#5c7a6d}.auth-art-bottom{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;color:#668273;font-size:.75rem}.auth-art-bottom b{color:#31806b}.auth-panel{align-self:center;width:min(440px,100%);padding:45px 54px}.back-link{display:inline-block;margin-bottom:42px;color:#668078;font-size:.84rem;font-weight:600}.auth-heading h1{font-size:2.2rem;margin:11px 0}.auth-heading p{margin:0 0 25px;color:var(--muted);font-size:.92rem}.auth-form{display:grid;gap:18px}.password-wrap{position:relative}.password-wrap input{padding-right:62px}.password-wrap button{position:absolute;right:11px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:var(--green);font-size:.78rem;font-weight:700}.field-error:empty{display:none}.submit-button{width:100%;margin-top:4px}.submit-button span{margin-left:auto}.auth-switch{margin-top:25px;text-align:center;font-size:.86rem;color:#70817b}.auth-switch a{color:var(--green);font-weight:700}.auth-privacy{margin-top:28px;text-align:center;color:#84948e;font-size:.76rem}.notice{margin-bottom:17px;font-size:.84rem}@media(max-width:760px){.auth-page{grid-template-columns:1fr;width:min(500px,calc(100% - 28px));margin:25px auto 42px}.auth-art{display:none}.auth-panel{padding:32px 25px}.back-link{margin-bottom:34px}}
  `],
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly form = this.fb.nonNullable.group({ correo: ['', [Validators.required, Validators.email]], password: ['', [Validators.required]] });
  readonly error = signal('');
  readonly busy = signal(false);
  readonly showPassword = signal(false);
  readonly registered = signal(this.route.snapshot.queryParamMap.has('registered'));

  submit(): void {
    this.error.set(''); this.busy.set(true);
    const { correo, password } = this.form.getRawValue();
    this.auth.signIn(correo, password).subscribe({
      next: (pair) => {
        const requested = this.route.snapshot.queryParamMap.get('returnUrl');
        const destination = requested?.startsWith('/') ? requested : pair.user.rol === 'Administrador' || pair.user.rol === 'Dependiente' ? '/admin' : '/catalog';
        this.router.navigateByUrl(destination);
      },
      error: (error: unknown) => { this.error.set(apiErrorMessage(error, 'No pudimos iniciar sesión. Revisa tus datos.')); this.busy.set(false); },
      complete: () => this.busy.set(false),
    });
  }
}
