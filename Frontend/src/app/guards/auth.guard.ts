import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import {
  SessionService
} from '../services/session.service';

// ==================== AUTH GUARD ====================

export const authGuard: CanActivateFn = () => {

  const session = inject(SessionService);

  const router = inject(Router);

  return session.isAuthenticated()

    ? true

    : router.createUrlTree(['/login']);

};

// ==================== CLIENT GUARD ====================

export const clientGuard: CanActivateFn = () => {

  const session = inject(SessionService);

  const router = inject(Router);

  if (!session.isAuthenticated()) {

    return router.createUrlTree(['/login']);

  }

  return session.isClient()

    ? true

    : router.createUrlTree(['/shop']);

};

// ==================== FARMER GUARD ====================

export const farmerGuard: CanActivateFn = () => {

  const session = inject(SessionService);

  const router = inject(Router);

  if (!session.isAuthenticated()) {

    return router.createUrlTree(['/login']);

  }

  return session.isAgriculteur()

    ? true

    : router.createUrlTree(['/shop']);

};