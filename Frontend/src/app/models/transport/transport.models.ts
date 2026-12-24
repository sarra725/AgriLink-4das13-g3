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
  DISPONIBLE: 'Disponible',
  AFFECTE: 'Affecté',
  EN_MAINTENANCE: 'En maintenance',
};

export const VALIDATIONS: Record<string, string> = {
  EN_ATTENTE: 'En attente',
  VALIDE: 'Validé',
  REFUSE: 'Refusé',
};

export const STATUTS_LIVRAISON: Record<string, string> = {
  CREEE: 'Créée',
  AFFECTEE: 'Affectée',
  EN_COURS: 'En cours',
  LIVREE: 'Livrée',
  ECHOUEE: 'Échouée',
  ANNULEE: 'Annulée',
};

export const TYPES_EVENEMENT: Record<string, string> = {
  CREATION: 'Création',
  AFFECTATION: 'Affectation',
  LIBERATION: 'Libération du véhicule',
  CHANGEMENT_STATUT: 'Changement de statut',
  CONFIRMATION: 'Réception confirmée',
  RETARD: 'Retard',
  PRODUIT_ENDOMMAGE: 'Produit endommagé',
  ECHEC_LIVRAISON: 'Échec de livraison',
};

export const TYPES_INCIDENT = ['RETARD', 'PRODUIT_ENDOMMAGE', 'ECHEC_LIVRAISON'];