import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthenticationService } from '../services/authentication.service';
export const jwtInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthenticationService);
  const router = inject(Router);
  const url = new URL(request.url, window.location.origin);
  const isApi = url.origin === 'http://localhost:3000' && url.pathname.startsWith('/api/');
  const isAuth = ['/api/login', '/api/register'].includes(url.pathname);
  const outgoing = isApi && !isAuth && auth.isLoggedIn()
    ? request.clone({ setHeaders: { Authorization: `Bearer ${auth.getToken()}` } }) : request;
  return next(outgoing).pipe(catchError((error: HttpErrorResponse) => {
    if (isApi && !isAuth && error.status === 401) {
      auth.logout();
      void router.navigate(['/login'], { queryParams: { returnUrl: router.url, expired: '1' } });
    }
    return throwError(() => error);
  }));
};
