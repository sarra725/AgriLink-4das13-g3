// Les types renvoyés par le microservice Santé des cultures (health-service).

export interface Plante {
  id: number;
  name: string;
  scientificName: string | null;
  description: string | null;
  family: string | null;
  variety: string | null;
  imageUrl: string | null;
  active: boolean;
}

export interface Symptome {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  active: boolean;
}

/** Une question du questionnaire : un symptôme associé à une plante. */
export interface SymptomePlante {
  id: number; // plantSymptomId
  plantId: number;
  plantName: string;
  symptomId: number;
  symptomName: string;
  displayOrder: number | null;
  helpText: string | null;
}

export type TypeTraitement = 'CHEMICAL' | 'BIOLOGICAL' | 'CULTURAL' | 'MECHANICAL' | 'PREVENTIVE';

export interface Traitement {
  id: number;
  name: string;
  description: string | null;
  treatmentType: TypeTraitement;
  instructions: string | null;
  dosage: string | null;
  frequency: string | null;
  duration: string | null;
  precautions: string | null;
  active: boolean;
}

export interface Maladie {
  id: number;
  name: string;
  scientificName: string | null;
  causes: string | null;
  prevention: string | null;
  active: boolean;
  treatments: Traitement[];
}

export interface ConditionRegle {
  id: number;
  plantSymptomId: number;
  symptomName: string;
  weight: number;
}

export interface Regle {
  id: number;
  diseaseId: number;
  diseaseName: string;
  plantId: number | null;
  plantName: string | null;
  name: string;
  description: string | null;
  matchType: 'ANY' | 'ALL';
  priority: number;
  minMatchPercentage: number;
  active: boolean;
  conditions: ConditionRegle[];
}

export interface ResultatDiagnostic {
  id: number;
  diseaseName: string;
  matchPercentage: number;
  matchedCount: number;
  totalCount: number;
  explanation: string;
  recommendation: string;
  treatments: Traitement[];
}

export interface Diagnostic {
  id: number;
  farmId: number;
  cultureId: number | null;
  plantId: number;
  plantName: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  diagnosedAt: string | null;
  createdAt: string;
  notes: string | null;
  observedSymptomIds: number[];
  results: ResultatDiagnostic[];
}

/** Ferme renvoyée par exploitation-service (on ne garde que ce qui nous sert). */
export interface Ferme {
  id: number;
  nom: string;
  idAgriculteur: number;
}

/** Culture renvoyée par exploitation-service (on ne garde que ce qui nous sert). */
export interface Culture {
  id: number;
  typeCulture: string;
  variete: string | null;
  statut: 'EN_CROISSANCE' | 'MALADE' | 'RECOLTEE';
  nomParcelle: string | null;
  idFerme: number;
}
