import { Role } from '../enumeration/role';

export interface User {

  id?: number;

  keycloakId?: string;

  nom: string;

  prenom: string;

  email: string;

  telephone?: string | null;

  adresse?: string | null;

  imageUrl?: string | null;

  entreprise?: string | null;

  dateCreation?: string | null;

  actif?: boolean;

  role: Role;

}

// Authenticated Farm Shop user

export interface SessionUser extends User {

  id: number;

  authUserId?: number;

  keycloakId: string;

    role: Role.CLIENT | Role.AGRICULTEUR | Role.TRANSPORTEUR | Role.ADMIN;
}

// Registration request

export interface UserRequest {

  nom: string;

  prenom: string;

  email: string;

  password: string;

  telephone?: string;

  adresse?: string;

  imageUrl?: string;

  entreprise?: string;

  role: Role.CLIENT | Role.AGRICULTEUR | Role.TRANSPORTEUR;

}