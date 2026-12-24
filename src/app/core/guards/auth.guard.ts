import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { redirect: state.url } });
};

/** Impide entrar a /login o /registro si ya hay sesión. */
export const guestGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  // Con ?demo se empieza siempre de nuevo: la sesión anterior pudo borrarse con el servidor.
  if (environment.demo && route.queryParamMap.has('demo')) {
    auth.logout(false);
    return true;
  }
  return auth.isAuthenticated() ? router.createUrlTree(['/negocios']) : true;
};
