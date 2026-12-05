import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { API_URL, Page } from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';

interface ManagedUser {
  idUsuario: number;
  nombre: string;
  apellidos: string;
  correo: string;
  telefono: string | null;
  estado: boolean;
  rol: string;
  fechaRegistro: string;
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="page-wrap"><div class="page-title admin-title"><div><span class="eyebrow">Administración</span><h1>{{ isCustomers() ? 'Clientes' : 'Usuarios y permisos' }}</h1><p>{{ isCustomers() ? 'Consulta y administra las cuentas de clientes.' : 'Administra empleados, roles y accesos al sistema.' }}</p></div>@if ((isCustomers() && canCreateCustomer()) || (!isCustomers() && isAdmin())) { <button class="button" (click)="showCreate.update(v => !v)">{{ showCreate() ? 'Cerrar' : (isCustomers() ? '+ Nuevo cliente' : '+ Nuevo usuario') }}</button> }</div>
      @if (notice()) { <div class="notice" [class.error-notice]="isError()">{{ notice() }}</div> }
      @if (showCreate() && (isCustomers() ? canCreateCustomer() : isAdmin())) { <form class="form-card" [formGroup]="form" (ngSubmit)="create()"><h2>{{ isCustomers() ? 'Registrar cliente' : 'Crear usuario' }}</h2><div class="form-grid"><div class="field"><label>Nombre *</label><input formControlName="nombre" maxlength="100"></div><div class="field"><label>Apellidos *</label><input formControlName="apellidos" maxlength="100"></div><div class="field"><label>Correo *</label><input type="email" formControlName="correo" maxlength="150"></div><div class="field"><label>Teléfono</label><input formControlName="telefono" maxlength="20"></div>@if (!isCustomers()) { <div class="field"><label>Rol *</label><select formControlName="rol"><option value="Dependiente">Dependiente</option><option value="Farmaceutico">Farmacéutico</option></select></div> }<div class="field"><label>Contraseña temporal *</label><input type="password" formControlName="password" maxlength="128"></div><button class="button span-2" [disabled]="form.invalid || saving()">{{ saving() ? 'Creando...' : (isCustomers() ? 'Crear cliente' : 'Crear usuario') }}</button></div></form> }
      <section class="catalog-management"><div class="section-heading"><div><h2>{{ isCustomers() ? 'Cuentas de clientes' : 'Cuentas registradas' }}</h2><p class="muted">{{ total() }} resultados</p></div><div class="people-filters"><input class="search-box" placeholder="Buscar nombre o correo" (input)="search($event)">@if (!isCustomers()) { <select class="search-box" (change)="filterRole($event)"><option value="">Todos los roles</option><option>Administrador</option><option>Dependiente</option><option>Farmaceutico</option></select> }<select class="search-box" (change)="filterState($event)"><option value="">Activos e inactivos</option><option value="true">Activos</option><option value="false">Inactivos</option></select></div></div>
        @if (loading()) { <div class="loading-state">Cargando cuentas...</div> } @else if (rows().length) { <div class="people-list">@for (person of rows(); track person.idUsuario) { <article class="person-row"><span class="person-avatar">{{ person.nombre.charAt(0) }}</span><div class="person-info"><b>{{ person.nombre }} {{ person.apellidos }}</b><small>{{ person.correo }} · {{ person.telefono || 'Sin teléfono' }}</small></div>@if (!isCustomers() && isAdmin() && person.idUsuario !== currentUserId() && person.rol !== 'Administrador') { <select class="role-select" [value]="person.rol" (change)="changeRole(person, $event)"><option value="Dependiente">Dependiente</option><option value="Farmaceutico">Farmacéutico</option></select> } @else { <span class="role-badge">{{ person.rol }}</span> }<span [class]="'status-pill ' + (person.estado ? '' : 'status-danger')">{{ person.estado ? 'Activa' : 'Inactiva' }}</span>@if (isCustomers() || isAdmin()) { <button class="text-button" [disabled]="person.idUsuario === currentUserId()" (click)="toggleState(person)">{{ person.estado ? 'Desactivar' : 'Activar' }}</button> }</article> }</div><div class="pagination"><button [disabled]="page() <= 1" (click)="changePage(page() - 1)">Anterior</button><span>Página {{ page() }}</span><button [disabled]="rows().length < 25" (click)="changePage(page() + 1)">Siguiente</button></div> } @else { <div class="empty-state"><h2>No hay cuentas con estos filtros</h2><p class="muted">Ajusta la búsqueda o los filtros.</p></div> }
      </section>
    </div>
  `,
  styles: [`
    .people-filters{display:flex;gap:8px;align-items:center}.people-filters .search-box{min-width:145px}.people-list{border:1px solid var(--line);border-radius:14px;background:white;overflow:hidden}.person-row{display:flex;align-items:center;gap:12px;padding:13px 15px;border-bottom:1px solid #edf1ee}.person-row:last-child{border:0}.person-avatar{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:#eaf3eb;color:var(--green);font-weight:800}.person-info{display:grid;gap:4px;flex:1;min-width:100px}.person-info b{font-size:.84rem}.person-info small{font-size:.7rem;color:#82918a}.role-badge,.role-select{font-size:.72rem;color:#527166}.role-select{padding:7px;border:1px solid var(--line);border-radius:8px;background:#fff}.person-row .text-button{border:0;background:transparent;color:#9a6454;font-weight:700;font-size:.72rem}.person-row button:disabled{opacity:.45}.pagination{display:flex;justify-content:center;align-items:center;gap:15px;padding:18px;color:#74857c;font-size:.8rem}.pagination button{padding:8px 11px;border:1px solid var(--line);border-radius:8px;background:white;color:var(--green)}@media(max-width:750px){.people-filters{flex-wrap:wrap}.section-heading{align-items:flex-start;flex-direction:column}.person-row{flex-wrap:wrap}.person-info{flex-basis:calc(100% - 60px)}.person-row .status-pill{margin-left:auto}}@media(max-width:480px){.people-filters>*{flex:1}.person-row{gap:8px;padding:11px}.person-row small{overflow-wrap:anywhere}}
  `],
})
export class AdminPeoplePage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(API_URL);
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);
  readonly isCustomers = signal(false);
  readonly rows = signal<ManagedUser[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showCreate = signal(false);
  readonly notice = signal('');
  readonly isError = signal(false);
  private query = '';
  private role = '';
  private state = '';
  readonly form = this.fb.nonNullable.group({ nombre: ['', Validators.required], apellidos: ['', Validators.required], correo: ['', [Validators.required, Validators.email]], telefono: [''], password: ['', [Validators.required, Validators.minLength(12)]], rol: ['Dependiente', Validators.required] });

  ngOnInit(): void { this.route.data.subscribe((data) => { this.isCustomers.set(data['mode'] === 'customers'); this.page.set(1); this.load(); }); }
  isAdmin(): boolean { return this.auth.user()?.rol === 'Administrador'; }
  canCreateCustomer(): boolean { return ['Administrador', 'Dependiente', 'Farmaceutico'].includes(this.auth.user()?.rol ?? ''); }
  currentUserId(): number { return this.auth.user()?.idUsuario ?? 0; }
  load(): void {
    let params = new HttpParams().set('page', this.page()).set('limit', 25);
    if (this.query) params = params.set('query', this.query);
    if (this.role && !this.isCustomers()) params = params.set('rol', this.role);
    if (this.state) params = params.set('estado', this.state);
    const path = this.isCustomers() ? 'admin/customers' : 'admin/users';
    this.loading.set(true);
    this.http.get<Page<ManagedUser>>(`${this.api}/${path}`, { params }).subscribe({ next: (result) => { this.rows.set(result.items); this.total.set(result.total); this.loading.set(false); }, error: (error: unknown) => { this.loading.set(false); this.setNotice(apiErrorMessage(error, 'No se pudieron cargar las cuentas.'), true); } });
  }
  search(event: Event): void { this.query = (event.target as HTMLInputElement).value.trim(); this.page.set(1); this.load(); }
  filterRole(event: Event): void { this.role = (event.target as HTMLSelectElement).value; this.page.set(1); this.load(); }
  filterState(event: Event): void { this.state = (event.target as HTMLSelectElement).value; this.page.set(1); this.load(); }
  changePage(value: number): void { this.page.set(value); this.load(); }
  create(): void {
    const customer = this.isCustomers();
    if (this.form.invalid || (customer ? !this.canCreateCustomer() : !this.isAdmin())) return;
    const { rol, ...details } = this.form.getRawValue();
    this.saving.set(true);
    this.http.post(`${this.api}/${customer ? 'admin/customers' : 'admin/users'}`, customer ? details : { ...details, rol }).subscribe({ next: () => { this.saving.set(false); this.showCreate.set(false); this.form.reset({ nombre: '', apellidos: '', correo: '', telefono: '', password: '', rol: 'Dependiente' }); this.setNotice(customer ? 'Cliente creado.' : 'Cuenta creada.', false); this.load(); }, error: (error: unknown) => { this.saving.set(false); this.setNotice(apiErrorMessage(error, customer ? 'No se pudo crear el cliente.' : 'No se pudo crear la cuenta.'), true); } });
  }
  toggleState(person: ManagedUser): void { const path = this.isCustomers() ? 'admin/customers' : 'admin/users'; this.http.patch(`${this.api}/${path}/${person.idUsuario}`, { estado: !person.estado }).subscribe({ next: () => { this.setNotice('Estado de la cuenta actualizado.', false); this.load(); }, error: (error: unknown) => this.setNotice(apiErrorMessage(error, 'No se pudo cambiar el estado.'), true) }); }
  changeRole(person: ManagedUser, event: Event): void { const rol = (event.target as HTMLSelectElement).value; this.http.patch(`${this.api}/admin/users/${person.idUsuario}`, { rol }).subscribe({ next: () => { this.setNotice('Rol actualizado.', false); this.load(); }, error: (error: unknown) => { (event.target as HTMLSelectElement).value = person.rol; this.setNotice(apiErrorMessage(error, 'No se pudo cambiar el rol.'), true); } }); }
  private setNotice(message: string, error: boolean): void { this.notice.set(message); this.isError.set(error); setTimeout(() => this.notice.set(''), 4500); }
}
