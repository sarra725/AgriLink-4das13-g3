export interface LotResponse {

  id: number;

  codeLot: string;

  produit: string;

  quantite: number;

  quantiteDisponible: number;

  quantiteReservee: number;

  qualite: 'EXCELLENTE' | 'BONNE' | 'MOYENNE';

  dateLimiteConservation: string;

  expire: boolean;

  idRecolte: number;

  idEntrepot: number;

  nomEntrepot: string;

  adresseEntrepot: string;

  idFerme: number;

}