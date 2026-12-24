import { Role } from '../enumeration/role';

export type TypeNotification =

  | 'NOUVELLE_COMMANDE'

  | 'COMMANDE_ACCEPTEE'

  | 'COMMANDE_REFUSEE'

  | 'COMMANDE_ANNULEE'

  | 'PAIEMENT_EFFECTUE'

  | 'LIVRAISON_DEMARREE'

  | 'LIVRAISON_TERMINEE';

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