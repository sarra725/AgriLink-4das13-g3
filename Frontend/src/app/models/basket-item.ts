import { OffreProduit } from './offre-produit';

export interface BasketItem {
  offre: OffreProduit;
  quantity: number;
}