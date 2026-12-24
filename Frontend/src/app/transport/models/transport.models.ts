// Les objets échangés avec le microservice Transport

export interface Lot {
  id: number;
  codeLot: string;
  produit: string;
  quantiteDisponible: number;
  adresseEntrepot: string;
}

export interface Transporteur {
  id: string;
  idUtilisateur: number;
  prenom?: string;
  nom?: string;
  email?: string;
  telephone: string;
  nomEntreprise: string;
  zonesCouverture?: string[];
  disponible?: boolean;
  statutValidation?: string;
}

export interface Vehicule {
  id: string;
  transporteurId: string;
  numeroImmatriculation: string;
  capaciteKg: number;
  statut: string;
}

export interface Livraison {
  id: string;
  idCommande: number;
  idLot: number;
  idClient: number;
  idVendeur?: number;
  quantiteKg: number;
  datePrevue: string;
  statut: string;
  coutEstime?: number;
  itineraire?: {
    origine?: string;
    destination?: string;
    distanceKm?: number;
    dureeEstimeeMinutes?: number;
  };
}

export interface Evenement {
  type: string;
  commentaire?: string;
  dateHeureEvenement: string;
  nouveauStatut?: string;
}

export interface Affectation {
  id: string;
  idLivraison: string;
  idVehicule: string;
  datePrevue: string;
  modeAffectation: string;
  actif: boolean;
}

export const STATUTS_VEHICULE: Record<string, string> = {
  DISPONIBLE: 'Available',
  AFFECTE: 'Assigned',
  EN_MAINTENANCE: 'Under maintenance',
};

export const VALIDATIONS: Record<string, string> = {
  EN_ATTENTE: 'Pending',
  VALIDE: 'Approved',
  REFUSE: 'Rejected',
};

export const STATUTS_LIVRAISON: Record<string, string> = {
  CREEE: 'Created',
  AFFECTEE: 'Assigned',
  EN_COURS: 'In progress',
  LIVREE: 'Delivered',
  ECHOUEE: 'Failed',
  ANNULEE: 'Cancelled',
};

export const TYPES_EVENEMENT: Record<string, string> = {
  CREATION: 'Creation',
  AFFECTATION: 'Assignment',
  LIBERATION: 'Vehicle released',
  CHANGEMENT_STATUT: 'Status change',
  CONFIRMATION: 'Receipt confirmed',
  RETARD: 'Delay',
  PRODUIT_ENDOMMAGE: 'Damaged product',
  ECHEC_LIVRAISON: 'Delivery failure',
};
export interface Commande {
  idCommande: number;
  statut: string;
  idClient: number;
  idVendeur: number;
  idLot: number;
  quantiteKg: number;
  adresseLivraison: string;
}

export const TYPES_INCIDENT = ['RETARD', 'PRODUIT_ENDOMMAGE', 'ECHEC_LIVRAISON'];
