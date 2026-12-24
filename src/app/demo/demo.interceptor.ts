import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { from, map, switchMap, throwError, of } from 'rxjs';
import { environment } from '../../environments/environment';

/** En la demostración contesta las peticiones a la API sin salir del navegador. */
export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.demo || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }
  return from(import('./servidor-demo')).pipe(
    map((m) =>
      m.responder(
        req.method,
        req.url.slice(environment.apiUrl.length),
        req.body,
        Number(req.headers.get('X-Id-Negocio')),
      ),
    ),
    switchMap(({ status, body }) =>
      status < 400
        ? of(new HttpResponse({ status, body }))
        : throwError(() => new HttpErrorResponse({ status, error: body, url: req.url })),
    ),
  );
};
