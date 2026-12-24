// ==================== DELIVERY STATUS ====================

export type StatutLivraison =
  | 'CREEE'
  | 'AFFECTEE'
  | 'EN_COURS'
  | 'LIVREE'
  | 'ECHOUEE'
  | 'ANNULEE';

// ==================== ROUTE ====================

export interface ItineraireResponse {

  id: string | null;

  origine: string;

  destination: string;

distanceKm: number | null;

dureeEstimeeMinutes: number | null;

}

// ==================== DELIVERY ====================

export interface TransportLivraisonResponse {

  id: string;

  idCommande: number;

  idLot: number;

  idClient: number;

  idVendeur: number;

  quantiteKg: number;

  datePrevue: string;

  statut: StatutLivraison;

coutEstime: number | null;

  itineraire: ItineraireResponse | null;

}

// ==================== TRACKING EVENT ====================

export interface EvenementLivraison {

  id: string;

  type: string;

  nouveauStatut: StatutLivraison;

  commentaire: string;

  dateHeureEvenement: string;

}

// ==================== TRACKING ====================

export interface TransportSuiviResponse {

  idLivraison: string;

  statutActuel: StatutLivraison;

  evenements: EvenementLivraison[];

}

// ==================== ORDER TRACKING RESPONSE ====================

export interface SuiviCommandeResponse {

  commandeId: number;

  livraison: TransportLivraisonResponse;

  suivi: TransportSuiviResponse;

}