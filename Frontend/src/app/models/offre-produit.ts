import { User } from './user';

import { CategorieProduit }
  from '../enumeration/categorie-produit';

import { QualiteProduit }
  from '../enumeration/qualite-produit';

import { StatutOffre }
  from '../enumeration/statut-offre';

export interface OffreProduit {

  idOffre?: number;

  lotId?: number | null;

  nomProduit: string;

  description: string;

  prixUnitaire: number;

  unite: string;

  quantiteDispo: number;

  qualite: QualiteProduit;

  statut?: StatutOffre;

  categorie: CategorieProduit;

  imageUrl: string;

  datePub?: string;

  agriculteur?: User;

  agriculteurId?: number;

  nomAgriculteur?: string;

  prenomAgriculteur?: string;

}

export interface OffreProduitRequest {

  lotId?: number | null;

  nomProduit: string;

  description: string;

  prixUnitaire: number;

  unite: string;

  quantiteDispo: number;

  qualite: string;

  categorie: string;

  imageUrl: string;

  agriculteurId: number;

}