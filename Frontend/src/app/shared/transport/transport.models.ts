// export type StatutVehicule = 'DISPONIBLE' | 'AFFECTE' | 'EN_MAINTENANCE';

// export const STATUTS_VEHICULE: { value: StatutVehicule; label: string }[] = [
//   { value: 'DISPONIBLE', label: 'Disponible' },
//   { value: 'AFFECTE', label: 'Affecté' },
//   { value: 'EN_MAINTENANCE', label: 'En maintenance' },
// ];

// export type StatutValidation = 'EN_ATTENTE' | 'VALIDE' | 'REFUSE';

// /** Champs de la classe de base User (Transporteur hérite de User). */
// export interface User {
//   id: string;               // String car MongoDB (ObjectId)
//   nom?: string;
//   prenom?: string;
//   email?: string;
//   telephone: string;
//   nomEntreprise: string;
// }

// export interface Transporteur extends User {
//   idUtilisateur: number;
//   zonesCouverture: string[];
//   disponible: boolean;
//   statutValidation: StatutValidation;
// }

// /** Corps de POST / PUT /transporteurs (la validation passe par PATCH /{id}/validation). */
// export type TransporteurRequest = Omit<Transporteur, 'id' | 'statutValidation'>;

// export interface Vehicule {
//   id: string;
//   numeroImmatriculation: string;
//   capaciteKg: number;
//   statut: StatutVehicule;
//   transporteurId?: string;  // à retirer si ton VehiculeRequest n'a pas ce champ
// }
// export type VehiculeRequest = Omit<Vehicule, 'id'>;