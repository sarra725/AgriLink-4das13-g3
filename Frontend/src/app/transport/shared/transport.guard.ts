import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionService } from '../../services/session.service';
import { estTransporteur } from '../services/profil-transporteur';

export const transportGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  return estTransporteur(session.user()) ? true : router.createUrlTree(['/shop']);
};