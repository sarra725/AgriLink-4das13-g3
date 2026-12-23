import { Role } from '../enumeration/role';

export type TypeNotification =
  | 'NOUVELLE_COMMANDE'
  | 'COMMANDE_ACCEPTEE'
  | 'COMMANDE_REFUSEE'
  | 'COMMANDE_ANNULEE'
  | 'PAIEMENT_EFFECTUE';

export interface Notification {
  id: number;
  titre: string;
  message: string;
  type: TypeNotification;
  lue: boolean;
  dateCreation: string;
  destinataireId: number;
  roleDestinataire: Role;
  commandeId: number | null;
}