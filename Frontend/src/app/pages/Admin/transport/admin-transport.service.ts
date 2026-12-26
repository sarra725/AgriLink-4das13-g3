import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** Transport via la Gateway ; le token admin est ajouté par auth.interceptor.ts (préfixe /transport/). Rôle ADMIN accepté par transport-service. */
const API = 'http://localhost:8080/transport';

export type StatutLivraison = 'CREEE' | 'AFFECTEE' | 'EN_COURS' | 'LIVREE' | 'ECHOUEE' | 'ANNULEE';
export type StatutValidation = 'EN_ATTENTE' | 'VALIDE' | 'REFUSE';
export type StatutVehicule = 'DISPONIBLE' | 'AFFECTE' | 'EN_MAINTENANCE';

export interface Livraison {
    id: string;
    idCommande: number;
    idLot: number;
    idClient: number;
    idVendeur: number;
    quantiteKg: number;
    datePrevue: string;
    statut: StatutLivraison;
    coutEstime: number | null;
    itineraire: { origine: string; destination: string; distanceKm: number | null; dureeEstimeeMinutes: number | null } | null;
}

export interface Transporteur {
    id: string;
    idUtilisateur: number;
    nom: string | null;
    prenom: string | null;
    email: string | null;
    telephone: string;
    nomEntreprise: string;
    zonesCouverture: string[] | null;
    disponible: boolean;
    statutValidation: StatutValidation;
}

export interface Vehicule {
    id: string;
    transporteurId: string;
    numeroImmatriculation: string;
    capaciteKg: number;
    statut: StatutVehicule;
}

export interface Affectation {
    id: string;
    idLivraison: string;
    idVehicule: string;
    datePrevue: string;
    dateAffectation: string;
    modeAffectation: 'AUTOMATIQUE' | 'MANUELLE';
    actif: boolean;
}

export interface Evenement {
    id: string;
    type: string;
    nouveauStatut: StatutLivraison | null;
    commentaire: string | null;
    dateHeureEvenement: string;
}

export interface Suivi { idLivraison: string; statutActuel: StatutLivraison; evenements: Evenement[]; }

@Injectable({ providedIn: 'root' })
export class AdminTransportService {
    private readonly http = inject(HttpClient);

    // ---------- lectures ----------
    livraisons(): Observable<Livraison[]> { return this.http.get<Livraison[]>(`${API}/livraisons`); }
    transporteurs(): Observable<Transporteur[]> { return this.http.get<Transporteur[]>(`${API}/transporteurs`); }
    vehicules(): Observable<Vehicule[]> { return this.http.get<Vehicule[]>(`${API}/vehicules`); }
    affectations(): Observable<Affectation[]> { return this.http.get<Affectation[]>(`${API}/affectations`); }
    suivi(idLivraison: string): Observable<Suivi> { return this.http.get<Suivi>(`${API}/livraisons/${idLivraison}/suivi`); }

    /** Véhicules libres à la date prévue, avec une capacité suffisante. */
    vehiculesDisponibles(date: string, quantiteKg: number): Observable<Vehicule[]> {
        const params = new HttpParams().set('date', date).set('quantiteKg', quantiteKg);
        return this.http.get<Vehicule[]>(`${API}/vehicules/disponibles`, { params });
    }

    // ---------- actions de l'administrateur ----------
    /** Valider ou refuser le profil d'un transporteur (seul un transporteur VALIDE reçoit des livraisons). */
    valider(idTransporteur: string, statutValidation: StatutValidation): Observable<Transporteur> {
        return this.http.patch<Transporteur>(`${API}/transporteurs/${idTransporteur}/validation`, { statutValidation });
    }

    affecterAutomatiquement(idLivraison: string): Observable<Affectation> {
        return this.http.post<Affectation>(`${API}/livraisons/${idLivraison}/affectations/automatique`, {});
    }

    affecterManuellement(idLivraison: string, idVehicule: string): Observable<Affectation> {
        return this.http.post<Affectation>(`${API}/livraisons/${idLivraison}/affectations/manuelle`, { idVehicule });
    }

    retirerAffectation(idAffectation: string): Observable<void> {
        return this.http.delete<void>(`${API}/affectations/${idAffectation}`);
    }

    annuler(idLivraison: string, commentaire: string): Observable<Livraison> {
        return this.http.patch<Livraison>(`${API}/livraisons/${idLivraison}/statut`, { nouveauStatut: 'ANNULEE', commentaire });
    }

    reinitialiserTentatives(idLivraison: string): Observable<void> {
        return this.http.delete<void>(`${API}/livraisons/${idLivraison}/tentatives`);
    }

    /** Mettre un véhicule en maintenance ou le rendre disponible (PUT complet attendu par Transport). */
    changerStatutVehicule(v: Vehicule, statut: StatutVehicule): Observable<Vehicule> {
        return this.http.put<Vehicule>(`${API}/vehicules/${v.id}`, {
            transporteurId: v.transporteurId, numeroImmatriculation: v.numeroImmatriculation, capaciteKg: v.capaciteKg, statut,
        });
    }
}