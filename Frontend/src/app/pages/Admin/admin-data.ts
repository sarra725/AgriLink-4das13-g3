import { Role } from '../../enumeration/role';

/** Statut d'un compte dans le service Auth (champ actif). */
export type AdminStatus = 'ACTIVE' | 'INACTIVE';

/** Utilisateur tel que l'affiche la page (construit à partir du User du service Auth). */
export interface AdminUser {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    location: string;
    organization: string;
    role: Role;
    status: AdminStatus;
    joined: string;
}

/** Brouillon du formulaire d'ajout / de modification (le mot de passe ne sert qu'à la création). */
export interface AdminDraft extends AdminUser {
    password: string;
}

/** Événement du journal : inscriptions (Auth), publications (Community), actions de l'admin dans cette session. */
export interface AdminActivity {
    id: string;
    title: string;
    detail: string;
    date: string;
    category: 'USER' | 'COMMUNITY' | 'ADMIN';
}

/** Chiffres d'un microservice ; available = false si le service n'a pas répondu. */
export interface ModuleStat {
    name: string;
    description: string;
    primary: number;
    unit: string;
    secondary: string;
    color: string;
    available: boolean;
}

/** Une barre du graphique des livraisons (Transport). */
export interface TrendPoint {
    label: string;
    planned: number;
    delivered: number;
}

/** Description des rôles de la plateforme (texte de présentation ; les comptes et les nombres viennent du service Auth). */
export const ADMIN_ROLES = [
    { value: Role.ADMIN, label: 'Administrator', description: 'Platform supervision and user administration.', permissions: ['View platform statistics', 'Manage user accounts', 'Assign roles', 'Review activity'] },
    { value: Role.AGRICULTEUR, label: 'Farmer', description: 'Farm management, stock and market offers.', permissions: ['Manage own farms', 'Manage own offers', 'Process own orders', 'Track deliveries'] },
    { value: Role.CLIENT, label: 'Customer', description: 'Market purchases and order tracking.', permissions: ['Browse products', 'Place orders', 'Manage own payments', 'Track own deliveries'] },
    { value: Role.TRANSPORTEUR, label: 'Carrier', description: 'Vehicle management and delivery operations.', permissions: ['Manage own vehicles', 'View assigned deliveries', 'Update delivery status', 'Confirm delivery'] },
] as const;