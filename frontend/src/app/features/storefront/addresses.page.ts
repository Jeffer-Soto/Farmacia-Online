import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { API_URL, Address } from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-wrap"><div class="page-title"><span class="eyebrow">Tus datos guardados</span><h1>Mis direcciones</h1><p>Administra las direcciones que puedes usar para tus pedidos a domicilio.</p></div>
      @if (notice()) { <div class="notice" [class.error-notice]="isError()">{{ notice() }}</div> }
      <div class="address-layout"><section class="address-list"><h2>Direcciones guardadas</h2>
        @if (loading()) { <div class="loading-state">Cargando direcciones...</div> }
        @else if (addresses().length) { @for (address of addresses(); track address.idDireccion) { <article class="address-card"><span class="address-icon">⌖</span><div><b>{{ address.distrito }}, {{ address.canton }}</b><p>{{ address.direccionExacta }}<br>{{ address.provincia }}@if(address.codigoPostal){ · {{ address.codigoPostal }}}</p>@if(address.referencia){<small>Referencia: {{ address.referencia }}</small>}</div><button class="remove-address" (click)="remove(address.idDireccion)" aria-label="Eliminar dirección">×</button></article> } }
        @else { <div class="empty-state"><div class="empty-icon">⌖</div><h3>Aún no tienes direcciones</h3><p class="muted">Agrega una para agilizar tus pedidos a domicilio.</p></div> }
      </section>
      <form class="form-card" [formGroup]="form" (ngSubmit)="submit()"><div><h2>Agregar dirección</h2><p class="muted">Completa los datos de entrega.</p></div><div class="form-grid">
        <div class="field"><label for="province">Provincia *</label><select id="province" formControlName="provincia"><option value="">Selecciona</option>@for (province of provinces; track province) { <option [value]="province">{{ province }}</option> }</select></div>
        <div class="field"><label for="canton">Cantón *</label><input id="canton" formControlName="canton"></div>
        <div class="field"><label for="district">Distrito *</label><input id="district" formControlName="distrito"></div>
        <div class="field"><label for="postal">Código postal</label><input id="postal" formControlName="codigoPostal"></div>
        <div class="field span-2"><label for="exact">Dirección exacta *</label><textarea id="exact" rows="2" formControlName="direccionExacta" placeholder="Señas, edificio, casa o local"></textarea></div>
        <div class="field span-2"><label for="reference">Referencia <span class="muted">(opcional)</span></label><input id="reference" formControlName="referencia" placeholder="Punto de referencia"></div>
        <button class="button span-2" [disabled]="form.invalid || saving()">{{ saving() ? 'Guardando...' : 'Guardar dirección' }} <span>→</span></button>
      </div></form></div>
    </div>
  `,
  styles: [`
    .address-layout{display:grid;grid-template-columns:1fr 1fr;gap:25px;align-items:start}.address-list>h2{font-size:1.2rem;margin:5px 0 15px}.address-card{display:flex;gap:13px;align-items:flex-start;margin-bottom:12px;padding:18px;border:1px solid var(--line);border-radius:14px;background:#fff}.address-icon{display:grid;place-items:center;flex:0 0 37px;height:37px;border-radius:12px;background:#e7f3ea;color:var(--green);font-size:1.2rem}.address-card b{font-size:.88rem}.address-card p{margin:6px 0;color:#73837c;font-size:.81rem;line-height:1.5}.address-card small{color:#95a099;font-size:.73rem}.remove-address{margin-left:auto;border:0;background:transparent;color:#aab6b0;font-size:1.35rem}.remove-address:hover{color:#b85341}.address-layout .form-card{gap:14px}.address-layout .form-card h2{margin:0 0 5px;font-size:1.2rem}.address-layout .form-card p{margin:0;font-size:.82rem}@media(max-width:800px){.address-layout{grid-template-columns:1fr}}
  `],
})
export class AddressesPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(API_URL);
  readonly addresses = signal<Address[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly notice = signal('');
  readonly isError = signal(false);
  readonly provinces = ['San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón'];
  readonly form = this.fb.nonNullable.group({ provincia: ['', Validators.required], canton: ['', [Validators.required, Validators.maxLength(100)]], distrito: ['', [Validators.required, Validators.maxLength(100)]], direccionExacta: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]], codigoPostal: ['', Validators.maxLength(20)], referencia: ['', Validators.maxLength(255)] });

  ngOnInit(): void { this.load(); }
  load(): void { this.http.get<Address[]>(`${this.api}/addresses`).subscribe({ next: (items) => { this.addresses.set(items); this.loading.set(false); }, error: () => { this.loading.set(false); this.isError.set(true); this.notice.set('No pudimos cargar tus direcciones.'); } }); }
  submit(): void { if (this.form.invalid) return; this.saving.set(true); this.http.post<Address>(`${this.api}/addresses`, this.form.getRawValue()).subscribe({ next: () => { this.form.reset(); this.saving.set(false); this.isError.set(false); this.notice.set('Dirección guardada.'); this.load(); }, error: (error: unknown) => { this.saving.set(false); this.isError.set(true); this.notice.set(apiErrorMessage(error, 'No se pudo guardar la dirección.')); } }); }
  remove(id: number): void { this.http.delete<void>(`${this.api}/addresses/${id}`).subscribe({ next: () => { this.addresses.update((items) => items.filter((item) => item.idDireccion !== id)); this.isError.set(false); this.notice.set('Dirección eliminada.'); }, error: () => { this.isError.set(true); this.notice.set('No se pudo eliminar la dirección.'); } }); }
}
