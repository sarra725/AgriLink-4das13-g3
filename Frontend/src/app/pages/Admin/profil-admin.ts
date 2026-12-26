import { Role } from '../../enumeration/role';
import { SessionUser } from '../../models/user';

/** Si le token Keycloak a le rôle ADMIN, renvoie son profil (le Marché ne gère pas les comptes admin) ; sinon null. */
export function profilAdmin(token: string): SessionUser | null {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const octets = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    const contenu = JSON.parse(new TextDecoder().decode(octets));

    const roles: string[] = contenu.realm_access?.roles ?? [];
    if (!roles.includes(Role.ADMIN)) return null;

    return {
        id: 0,
        keycloakId: contenu.sub,
        nom: contenu.family_name ?? '',
        prenom: contenu.given_name ?? '',
        email: contenu.email ?? '',
        role: Role.ADMIN,
    };
}