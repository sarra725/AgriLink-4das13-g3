import { TypeCarte } from '../enumeration/type-carte';

// ==================== ORIGINAL MODEL ====================

export interface CarteBancaire {

  idCarte?: number;

  derniersQuatreChiffres: string;

  expirationDate: string;

  type: TypeCarte;

}

// ==================== REQUEST ====================

export interface CarteBancaireRequest {

  clientId: number;

  derniersQuatreChiffres: string;

  expirationDate: string;

  type: TypeCarte;

}

// ==================== RESPONSE ====================

export interface CarteBancaireResponse {

  idCarte: number;

  derniersQuatreChiffres: string;

  expirationDate: string;

  type: TypeCarte;

  clientId: number;

  nomClient: string;

  prenomClient: string;

}