import { TypeCarte } from '../enumeration/type-carte';

export interface CarteBancaire {
  idCarte?: number;
  derniersQuatreChiffres: string;
  expirationDate: string;
  type: TypeCarte;
}
export interface CarteBancaireResponse {

  idCarte: number;

  derniersQuatreChiffres: string;

  expirationDate: string;

  type: string;

  clientId: number;

  nomClient: string;

  prenomClient: string;

}