import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../../enumeration/role';
import { SessionService } from '../../services/session.service';

/**
 * L'espace Administration est réservé aux comptes ADMIN :
 * - pas connecté → page de connexion, puis retour ici (returnUrl) ;
 * - connecté avec un autre rôle → sa page habituelle.
 */
export const adminGuard: CanActivateFn = (_route, state) => {
    const session = inject(SessionService);
    const router = inject(Router);

    if (!session.isAuthenticated()) {
        return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }
    switch (session.role()) {
        case Role.ADMIN:
            return true;
        case Role.TRANSPORTEUR:
            return router.createUrlTree(['/transport']);
        default:
            return router.createUrlTree(['/shop']);
    }
};