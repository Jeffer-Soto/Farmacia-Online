import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService, TokenPair } from './auth.service';

let refreshInFlight: Observable<TokenPair> | null = null;

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const skipRefresh = /\/auth\/(login|register|refresh|logout)$/.test(request.url);
  const access = auth.accessToken();
  const authorized = access ? request.clone({ setHeaders: { Authorization: `Bearer ${access}` } }) : request;

  return next(authorized).pipe(catchError((error: unknown) => {
    const isUnauthorized = typeof error === 'object' && error !== null && 'status' in error && error.status === 401;
    const refresh = auth.refreshToken();
    if (!isUnauthorized || skipRefresh || !refresh) return throwError(() => error);
    refreshInFlight ??= auth.refreshSession().pipe(
      finalize(() => { refreshInFlight = null; }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return refreshInFlight.pipe(
      switchMap((pair) => next(request.clone({ setHeaders: { Authorization: `Bearer ${pair.accessToken}` } }))),
      catchError((refreshError: unknown) => { auth.clear(); return throwError(() => refreshError); }),
    );
  }));
};
