import { HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject, firstValueFrom, of, throwError } from 'rxjs';
import { AuthService, TokenPair } from './auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  it('shares one refresh request between simultaneous 401 responses', async () => {
    const refreshResult = new Subject<TokenPair>();
    const refreshSession = vi.fn(() => refreshResult.asObservable());
    const auth = {
      accessToken: () => 'expired-access',
      refreshToken: () => 'refresh-token',
      refreshSession,
      clear: vi.fn(),
    } as unknown as AuthService;
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: auth }] });

    let initialRequests = 0;
    let retryRequests = 0;
    const next = (request: HttpRequest<unknown>) => {
      if (request.headers.get('Authorization') === 'Bearer renewed-access') {
        retryRequests++;
        return of(new HttpResponse({ status: 200, body: 'ok' }));
      }
      initialRequests++;
      return throwError(() => new HttpErrorResponse({ status: 401 }));
    };
    const requestA = TestBed.runInInjectionContext(() => authInterceptor(new HttpRequest('GET', '/api/a'), next));
    const requestB = TestBed.runInInjectionContext(() => authInterceptor(new HttpRequest('GET', '/api/b'), next));
    const responseA = firstValueFrom(requestA);
    const responseB = firstValueFrom(requestB);

    expect(initialRequests).toBe(2);
    expect(refreshSession).toHaveBeenCalledTimes(1);
    refreshResult.next({ accessToken: 'renewed-access' } as TokenPair);
    refreshResult.complete();

    await expect(responseA).resolves.toMatchObject({ status: 200 });
    await expect(responseB).resolves.toMatchObject({ status: 200 });
    expect(retryRequests).toBe(2);
  });
});
