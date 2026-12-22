import { Client } from './client';
import { Agriculteur } from './agriculteur';
import { Payment } from './payment';
import { StatutCommande } from '../enumeration/statut-commande';

import {
  LigneCommande,
  LigneCommandeRequest,
  LigneCommandeResponse
} from './ligne-commande';

export interface Commande {
  id?: number;
  dateCommande?: string;
  montantTotal: number;
  adresseLivraison: string;
  statut?: StatutCommande;
  client?: Client;
  agriculteur?: Agriculteur;
  lignesCommandes: LigneCommande[];
  payment?: Payment;
}

export interface CommandeRequest {
  clientId: number;
  adresseLivraison: string;
  lignesCommandes: LigneCommandeRequest[];
}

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