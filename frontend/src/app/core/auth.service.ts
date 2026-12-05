import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_URL } from './api';
import { inject } from '@angular/core';

export type Role = 'Administrador' | 'Dependiente' | 'Cliente' | 'Farmaceutico';
export interface User { idUsuario: number; nombre: string; apellidos: string; correo: string; rol: Role }
export interface TokenPair { accessToken: string; refreshToken: string; tokenType: 'Bearer'; expiresIn: number; user: User }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly user = signal<User | null>(this.read<User>('farmatica.user'));
  readonly accessToken = signal<string | null>(this.read<string>('farmatica.access'));
  readonly refreshToken = signal<string | null>(this.read<string>('farmatica.refresh'));

  signIn(correo: string, password: string): Observable<TokenPair> {
    return this.http.post<TokenPair>(`${this.api}/auth/login`, { correo, password }).pipe(tap((pair) => this.save(pair)));
  }

  register(payload: { nombre: string; apellidos: string; correo: string; telefono?: string; password: string }): Observable<User> {
    return this.http.post<User>(`${this.api}/auth/register`, payload);
  }

  refreshSession(): Observable<TokenPair> {
    return this.http.post<TokenPair>(`${this.api}/auth/refresh`, { refreshToken: this.refreshToken() }).pipe(tap((pair) => this.save(pair)));
  }

  logout(): Observable<void> {
    const refreshToken = this.refreshToken();
    const request = refreshToken
      ? this.http.post<void>(`${this.api}/auth/logout`, { refreshToken })
      : new Observable<void>((subscriber) => subscriber.complete());
    return request.pipe(tap({ complete: () => this.clear() }));
  }

  clear(): void {
    this.accessToken.set(null);
    this.refreshToken.set(null);
    this.user.set(null);
    sessionStorage.removeItem('farmatica.access');
    sessionStorage.removeItem('farmatica.refresh');
    sessionStorage.removeItem('farmatica.user');
  }

  private save(pair: TokenPair): void {
    this.accessToken.set(pair.accessToken);
    this.refreshToken.set(pair.refreshToken);
    this.user.set(pair.user);
    sessionStorage.setItem('farmatica.access', pair.accessToken);
    sessionStorage.setItem('farmatica.refresh', pair.refreshToken);
    sessionStorage.setItem('farmatica.user', JSON.stringify(pair.user));
  }

  private read<T>(key: string): T | null {
    try {
      const value = sessionStorage.getItem(key);
      return value ? JSON.parse(value) as T : null;
    } catch {
      return null;
    }
  }
}
