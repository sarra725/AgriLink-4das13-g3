import { StatutPayment } from '../enumeration/statut-payment';
import { MethodePayment } from '../enumeration/methode-payment';
import { StatutCommande } from '../enumeration/statut-commande';

export interface Payment {
  id?: number;
  montant: number;
  datePayment?: string;
  methode: MethodePayment;
  statut?: StatutPayment;
}
export interface PaymentRequest {

  commandeId: number;

  clientId: number;

  methode: MethodePayment;

  carteId?: number;

}


export interface PaymentResponse {

  id: number;

  montant: number;

  datePayment: string;

  methode: MethodePayment;

  statut: StatutPayment;

  commandeId: number;

  statutCommande: StatutCommande;

  clientId: number;

  agriculteurId: number;

}