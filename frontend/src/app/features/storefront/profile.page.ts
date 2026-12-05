import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { API_URL } from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';

interface Profile { nombre: string; apellidos: string; correo: string; telefono: string | null }

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-wrap"><div class="page-title"><span class="eyebrow">Tu cuenta</span><h1>Mi perfil</h1><p>Mantén tus datos de contacto actualizados.</p></div>
      @if (notice()) { <div class="notice" [class.error-notice]="isError()">{{ notice() }}</div> }
      <div class="profile-layout"><nav class="account-menu"><a class="active">Datos personales</a>@if (isCustomer()) { <a routerLink="/account/addresses">Mis direcciones</a><a routerLink="/account/orders">Mis pedidos</a> }</nav>
        <div class="profile-panels"><form class="form-card profile-form" [formGroup]="form" (ngSubmit)="save()"><div><h2>Información personal</h2><p class="muted">Tu correo se usa para iniciar sesión.</p></div><div class="field"><label for="name">Nombre</label><input id="name" formControlName="nombre" autocomplete="given-name"></div><div class="field"><label for="surname">Apellidos</label><input id="surname" formControlName="apellidos" autocomplete="family-name"></div><div class="field"><label for="email">Correo electrónico</label><input id="email" type="email" formControlName="correo" readonly><small>Para cambiar tu correo, contacta con Farmatica.</small></div><div class="field"><label for="phone">Teléfono</label><input id="phone" formControlName="telefono" autocomplete="tel" placeholder="8888 8888"></div><button class="button" [disabled]="form.invalid || saving()">{{ saving() ? 'Guardando...' : 'Guardar cambios' }}</button></form>
          <section class="form-card account-options"><div><h2>Seguridad y cuenta</h2><p class="muted">Administra el acceso y el estado de tu cuenta.</p></div><button class="button button-outline" type="button" (click)="showPasswordDialog.set(true)">Cambiar contraseña</button>@if (isCustomer()) { <div class="account-danger"><h3>Administrar cuenta</h3><p>Puedes inactivarla temporalmente o eliminarla y borrar tus datos personales.</p><button class="button button-outline" type="button" (click)="openAccountDialog('deactivate')">Inactivar cuenta</button><button class="text-button delete-account" type="button" (click)="openAccountDialog('delete')">Eliminar cuenta</button></div> }</section>
        </div>
      </div>
      @if (showPasswordDialog()) { <div class="dialog-backdrop"><section class="account-dialog" role="dialog" aria-modal="true" aria-labelledby="password-title"><button class="dialog-close" type="button" aria-label="Cerrar" (click)="closePasswordDialog()">×</button><span class="eyebrow">Seguridad</span><h2 id="password-title">Cambiar contraseña</h2><p class="muted">Confirma tu contraseña actual. El cambio cerrará las demás sesiones.</p><form [formGroup]="passwordForm" (ngSubmit)="changePassword()"><div class="field"><label for="current-password">Contraseña actual</label><input id="current-password" type="password" formControlName="currentPassword" autocomplete="current-password"></div><div class="field"><label for="new-password">Nueva contraseña</label><input id="new-password" type="password" formControlName="newPassword" autocomplete="new-password"><small>Usa al menos 12 caracteres.</small></div><div class="field"><label for="confirm-password">Confirma la nueva contraseña</label><input id="confirm-password" type="password" formControlName="confirmPassword" autocomplete="new-password"></div>@if (passwordError()) { <p class="field-error">{{ passwordError() }}</p> }<div class="dialog-actions"><button class="button button-outline" type="button" (click)="closePasswordDialog()">Cancelar</button><button class="button" [disabled]="passwordForm.invalid || changingPassword()">{{ changingPassword() ? 'Actualizando...' : 'Cambiar contraseña' }}</button></div></form></section></div> }
      @if (accountAction()) { <div class="dialog-backdrop"><section class="account-dialog" role="dialog" aria-modal="true" aria-labelledby="account-action-title"><button class="dialog-close" type="button" aria-label="Cerrar" (click)="closeAccountDialog()">×</button><span class="eyebrow">Seguridad de la cuenta</span><h2 id="account-action-title">{{ accountAction() === 'delete' ? 'Eliminar cuenta' : 'Inactivar cuenta' }}</h2><p class="muted">{{ accountAction() === 'delete' ? 'Se borrarán tus datos de contacto y direcciones. Los registros de pedidos y ventas se conservarán anonimizados.' : 'Tu cuenta quedará desactivada y no podrás iniciar sesión. Un administrador podrá reactivarla.' }}</p><form [formGroup]="accountForm" (ngSubmit)="confirmAccountAction()"><div class="field"><label for="account-password">Confirma tu contraseña actual</label><input id="account-password" type="password" formControlName="password" autocomplete="current-password"></div>@if (accountError()) { <p class="field-error">{{ accountError() }}</p> }<div class="dialog-actions"><button class="button button-outline" type="button" (click)="closeAccountDialog()">Cancelar</button><button class="button" [disabled]="accountForm.invalid || accountBusy()">{{ accountBusy() ? 'Procesando...' : (accountAction() === 'delete' ? 'Eliminar cuenta' : 'Inactivar cuenta') }}</button></div></form></section></div> }
    </div>
  `,
  styles: [`
    .profile-layout{display:grid;grid-template-columns:220px 1fr;gap:25px;align-items:start}.account-menu{display:grid;gap:5px;padding:10px;border:1px solid var(--line);border-radius:13px;background:#fff}.account-menu a{padding:10px;border-radius:8px;color:#71837a;font-size:.84rem;font-weight:600}.account-menu a:hover,.account-menu a.active{background:#eaf4ec;color:var(--green)}.profile-panels{display:grid;gap:16px;align-items:start}.profile-form,.account-options{max-width:700px}.profile-form h2,.account-options h2{font-size:1.2rem;margin-bottom:5px}.profile-form p,.account-options p{font-size:.82rem;margin:0 0 5px}.profile-form .field small,.account-options .field small{color:#889790;font-size:.73rem}.profile-form .button,.account-options>.button{justify-self:start;min-width:170px}.account-options{gap:14px}.account-danger{display:grid;justify-items:start;gap:10px;padding-top:15px;border-top:1px solid var(--line)}.account-danger h3{margin:0;color:#87483e;font-size:.95rem}.account-danger p{color:#817d78}.delete-account{color:#a74938}.dialog-backdrop{position:fixed;z-index:60;inset:0;display:grid;place-items:center;padding:20px;background:#173b3970}.account-dialog{position:relative;width:min(480px,100%);max-height:calc(100vh - 40px);overflow:auto;padding:28px;border:1px solid var(--line);border-radius:18px;background:#fff;box-shadow:0 22px 70px #173b3930}.account-dialog h2{margin:10px 0 8px;font-size:1.45rem}.account-dialog>p{font-size:.86rem;line-height:1.55}.account-dialog form{display:grid;gap:14px;margin-top:18px}.dialog-close{position:absolute;right:16px;top:11px;border:0;background:transparent;color:#87978f;font-size:1.6rem}.dialog-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:4px}@media(max-width:700px){.profile-layout{grid-template-columns:1fr}.account-menu{grid-template-columns:repeat(3,1fr)}.account-menu a{text-align:center;padding:9px 5px;font-size:.74rem}.account-dialog{padding:24px 19px}.dialog-actions{flex-direction:column-reverse}.dialog-actions .button{width:100%}}
  `],
})
export class ProfilePage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(API_URL);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly saving = signal(false);
  readonly changingPassword = signal(false);
  readonly accountBusy = signal(false);
  readonly notice = signal('');
  readonly isError = signal(false);
  readonly showPasswordDialog = signal(false);
  readonly passwordError = signal('');
  readonly accountError = signal('');
  readonly accountAction = signal<'deactivate' | 'delete' | null>(null);
  readonly form = this.fb.nonNullable.group({ nombre: ['', [Validators.required, Validators.maxLength(100)]], apellidos: ['', [Validators.required, Validators.maxLength(100)]], correo: [{ value: '', disabled: true }], telefono: ['', [Validators.pattern(/^[0-9+() -]{7,20}$/)]] });
  readonly passwordForm = this.fb.nonNullable.group({ currentPassword: ['', [Validators.required, Validators.maxLength(128)]], newPassword: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]], confirmPassword: ['', [Validators.required, Validators.maxLength(128)]] });
  readonly accountForm = this.fb.nonNullable.group({ password: ['', [Validators.required, Validators.maxLength(128)]] });

  isCustomer(): boolean { return this.auth.user()?.rol === 'Cliente'; }
  closePasswordDialog(): void { this.showPasswordDialog.set(false); this.passwordError.set(''); this.passwordForm.reset({ currentPassword: '', newPassword: '', confirmPassword: '' }); }

  ngOnInit(): void { this.http.get<Profile>(`${this.api}/users/me`).subscribe({ next: (profile) => this.form.patchValue({ ...profile, telefono: profile.telefono ?? '' }), error: () => this.setNotice('No se pudo cargar el perfil.', true) }); }
  save(): void { if (this.form.invalid) return; this.saving.set(true); const { nombre, apellidos, telefono } = this.form.getRawValue(); this.http.patch<Profile>(`${this.api}/users/me`, { nombre, apellidos, ...(telefono ? { telefono } : {}) }).subscribe({ next: (profile) => { const user = this.auth.user(); if (user) this.auth.user.set({ ...user, nombre: profile.nombre, apellidos: profile.apellidos }); this.saving.set(false); this.setNotice('Tus datos se guardaron.', false); }, error: (error: unknown) => { this.saving.set(false); this.setNotice(apiErrorMessage(error, 'No se pudieron guardar tus datos.'), true); } }); }
  changePassword(): void {
    if (this.passwordForm.invalid) return;
    const { currentPassword, newPassword, confirmPassword } = this.passwordForm.getRawValue();
    if (newPassword !== confirmPassword) { this.passwordError.set('Las contraseñas nuevas no coinciden.'); return; }
    if (!window.confirm('¿Confirmas que quieres cambiar tu contraseña? Se cerrarán las demás sesiones.')) return;
    this.passwordError.set('');
    this.changingPassword.set(true);
    this.http.patch<void>(`${this.api}/users/me/password`, { currentPassword, newPassword }).subscribe({ next: () => { this.changingPassword.set(false); this.closePasswordDialog(); window.alert('La contraseña se cambió. Inicia sesión de nuevo con tu nueva contraseña.'); this.auth.clear(); void this.router.navigateByUrl('/login'); }, error: (error: unknown) => { this.changingPassword.set(false); this.passwordError.set(apiErrorMessage(error, 'No se pudo cambiar la contraseña.')); } });
  }
  openAccountDialog(action: 'deactivate' | 'delete'): void { this.accountError.set(''); this.accountForm.reset({ password: '' }); this.accountAction.set(action); }
  closeAccountDialog(): void { this.accountAction.set(null); this.accountError.set(''); this.accountForm.reset({ password: '' }); }
  confirmAccountAction(): void {
    const action = this.accountAction();
    if (!action || this.accountForm.invalid) return;
    const message = action === 'delete' ? '¿Confirmas eliminar tu cuenta? Esta acción anonimizará tus datos personales y no se puede deshacer.' : '¿Confirmas inactivar tu cuenta?';
    if (!window.confirm(message)) return;
    this.accountBusy.set(true);
    const request = action === 'delete'
      ? this.http.delete<void>(`${this.api}/users/me`, { body: this.accountForm.getRawValue() })
      : this.http.patch<void>(`${this.api}/users/me/deactivate`, this.accountForm.getRawValue());
    request.subscribe({ next: () => { this.accountBusy.set(false); window.alert(action === 'delete' ? 'La cuenta se eliminó y tus datos personales se anonimizaron.' : 'La cuenta se inactivó.'); this.auth.clear(); void this.router.navigateByUrl('/catalog'); }, error: (error: unknown) => { this.accountBusy.set(false); this.accountError.set(apiErrorMessage(error, 'No se pudo actualizar tu cuenta.')); } });
  }
  private setNotice(message: string, error: boolean): void { this.notice.set(message); this.isError.set(error); setTimeout(() => this.notice.set(''), 4000); }
}
