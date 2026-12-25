import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../../services/session.service';

/** true si l'utilisateur connecté est administrateur. */
export function estAdmin(session: SessionService): boolean {
  return (session.role() as string) === 'ADMIN';
}

/** La partie Santé demande d'être connecté. Sinon : page de connexion, puis retour ici. */
export const santeConnecteGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  return true;
};

/** Écrans Agriculteur (nouveau diagnostic, mes diagnostics) : rôle AGRICULTEUR. */
export const santeAgriculteurGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (session.isAgriculteur()) {
    return true;
  }
  return estAdmin(session) ? router.createUrlTree(['/sante/plantes']) : router.createUrlTree(['/']);
};

/** Écrans Administration (catalogue) : rôle ADMIN. */
export const santeAdminGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (estAdmin(session)) {
    return true;
  }
  return session.isAgriculteur() ? router.createUrlTree(['/sante/nouveau-diagnostic']) : router.createUrlTree(['/']);
};
