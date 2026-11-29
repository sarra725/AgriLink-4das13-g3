export type StatutVehicule = 'DISPONIBLE' | 'AFFECTE' | 'EN_MAINTENANCE';

export const STATUTS_VEHICULE: { value: StatutVehicule; label: string }[] = [
  { value: 'DISPONIBLE', label: 'Disponible' },
  { value: 'AFFECTE', label: 'Affecté' },
  { value: 'EN_MAINTENANCE', label: 'En maintenance' },
];

export interface Transporteur {
  id: string;               // String car MongoDB (ObjectId)
  idUtilisateur: number;
  telephone: string;
  nomEntreprise: string;
}
export type TransporteurRequest = Omit<Transporteur, 'id'>;

export interface Vehicule {
  id: string;
  numeroImmatriculation: string;
  capaciteKg: number;
  statut: StatutVehicule;
  transporteurId?: string;  // à retirer si ton VehiculeRequest n'a pas ce champ
}
export type VehiculeRequest = Omit<Vehicule, 'id'>;