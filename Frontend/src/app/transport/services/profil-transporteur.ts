import { Role } from '../../enumeration/role';
import { SessionUser } from '../../models/user';

/** Si le token a le rôle TRANSPORTEUR, renvoie son profil ; sinon null. */
export function profilTransporteur(token: string): SessionUser | null {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const octets = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const contenu = JSON.parse(new TextDecoder().decode(octets));

  const roles: string[] = contenu.realm_access?.roles ?? [];
  if (!roles.includes(Role.TRANSPORTEUR)) return null;

  return {
    id: 0,
    keycloakId: contenu.sub,
    nom: contenu.family_name ?? '',
    prenom: contenu.given_name ?? '',
    email: contenu.email ?? '',
    role: Role.TRANSPORTEUR as unknown as SessionUser['role'],
  };
}

export function estTransporteur(user: SessionUser | null): boolean {
  return (user?.role as Role | undefined) === Role.TRANSPORTEUR;
}