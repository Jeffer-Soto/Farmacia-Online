import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService, Role } from './auth.service';

export const authenticatedGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.user() ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const roles = route.data['roles'] as Role[] | undefined;
  if (auth.user() && roles?.includes(auth.user()!.rol)) return true;
  return router.createUrlTree(['/']);
};

export const adminSectionGuard: CanActivateChildFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const role = auth.user()?.rol;
  if (role === 'Administrador' || role === 'Dependiente') return true;
  if (role === 'Farmaceutico' && route.routeConfig?.path === 'customers') return true;
  return router.createUrlTree(['/']);
};
