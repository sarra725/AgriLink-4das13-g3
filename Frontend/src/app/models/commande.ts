import { User } from './user';

import {
  LigneCommande,
  LigneCommandeRequest,
  LigneCommandeResponse
} from './ligne-commande';

import { Payment } from './payment';

import { StatutCommande }
  from '../enumeration/statut-commande';

// ==================== COMMANDE ====================

export interface Commande {

  id?: number;

  dateCommande?: string;

  montantTotal: number;

  adresseLivraison: string;

  statut?: StatutCommande;

  client?: User;

  agriculteur?: User;

  lignesCommandes: LigneCommande[];

  payment?: Payment;

}

// ==================== REQUEST ====================

export interface CommandeRequest {

  clientId: number;

  adresseLivraison: string;

  lignesCommandes: LigneCommandeRequest[];

}

// ==================== RESPONSE ====================

export interface CommandeResponse {

  id: number;

  dateCommande: string;

  montantTotal: number;

  adresseLivraison: string;

  statut: StatutCommande;

  clientId: number;

  nomClient: string;

  prenomClient: string;

  agriculteurId: number;

  nomAgriculteur: string;

  prenomAgriculteur: string;

  lignesCommandes: LigneCommandeResponse[];

}