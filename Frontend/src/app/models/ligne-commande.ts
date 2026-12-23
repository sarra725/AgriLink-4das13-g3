import { OffreProduit } from './offre-produit';

// Modèle original
export interface LigneCommande {
  id?: number;
  qte: number;
  prixUnit: number;
  offreProduit: OffreProduit;
}

// Données envoyées au backend
export interface LigneCommandeRequest {
  offreId: number;
  qte: number;
}

// Données retournées par le backend
export interface LigneCommandeResponse {
  id: number;
  offreId: number;
  nomProduit: string;
  imageUrl: string;
  unite: string;
  qte: number;
  prixUnit: number;
  sousTotal: number;
}