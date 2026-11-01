import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthenticationService } from '../services/authentication.service';
export const authGuard: CanActivateFn = (_route, state) => {
  return inject(AuthenticationService).isLoggedIn() || inject(Router).createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url }
  });
};
