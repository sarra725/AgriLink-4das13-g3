import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Affectation, Commande, Evenement, Livraison, Lot, Transporteur, Vehicule } from '../models/transport.models';

// Tous les appels passent par la Gateway (8080), jamais par le port 8085
const API = 'http://localhost:8080/transport';

/** Transforme une erreur HTTP en message lisible. */
export function messageErreur(e: HttpErrorResponse): string {
   if (e.status === 401) return 'Sign in to do this';
  if (e.status === 403) return 'Your role does not allow this action';
  const corps = e.error;
  let message: string = corps?.message || corps?.error || '';
  if (corps?.details?.length) message += ' (' + corps.details.join(' ; ') + ')';
  return message || 'HTTP ' + e.status;
}

/** Ne garde que les filtres remplis. */
function params(filtres: object): HttpParams {
  let p = new HttpParams();
  for (const [cle, valeur] of Object.entries(filtres)) {
    if (valeur !== null && valeur !== undefined && valeur !== '') p = p.set(cle, String(valeur));
  }
  return p;
}

@Injectable({ providedIn: 'root' })
export class TransportService {
  private readonly http = inject(HttpClient);

  // ===== Communication synchrone 1 : Transport demande le lot à Exploitation =====
  lot(idLot: number): Observable<Lot> {
    return this.http.get<Lot>(`${API}/livraisons/lots/${idLot}`);
  }

  // ===== Communication synchrone 2 : Transport demande la commande au Marché =====
  commande(idCommande: number): Observable<Commande> {
    return this.http.get<Commande>(`${API}/livraisons/commandes/${idCommande}`);
  }

  // ===== Transporteurs =====
  transporteurs(): Observable<Transporteur[]> {
    return this.http.get<Transporteur[]>(`${API}/transporteurs`);
  }
  creerTransporteur(corps: object): Observable<Transporteur> {
    return this.http.post<Transporteur>(`${API}/transporteurs`, corps);
  }
  modifierTransporteur(id: string, corps: object): Observable<Transporteur> {
    return this.http.put<Transporteur>(`${API}/transporteurs/${id}`, corps);
  }
  validerTransporteur(id: string, statutValidation: string): Observable<unknown> {
    return this.http.patch(`${API}/transporteurs/${id}/validation`, { statutValidation });
  }
  supprimerTransporteur(id: string): Observable<unknown> {
    return this.http.delete(`${API}/transporteurs/${id}`);
  }

  // ===== Véhicules =====
  vehicules(): Observable<Vehicule[]> {
    return this.http.get<Vehicule[]>(`${API}/vehicules`);
  }
  vehiculesDisponibles(date: string, quantiteKg: number | null): Observable<Vehicule[]> {
    return this.http.get<Vehicule[]>(`${API}/vehicules/disponibles`, { params: params({ date, quantiteKg }) });
  }
  creerVehicule(corps: object): Observable<Vehicule> {
    return this.http.post<Vehicule>(`${API}/vehicules`, corps);
  }
  modifierVehicule(id: string, corps: object): Observable<Vehicule> {
    return this.http.put<Vehicule>(`${API}/vehicules/${id}`, corps);
  }
  supprimerVehicule(id: string): Observable<unknown> {
    return this.http.delete(`${API}/vehicules/${id}`);
  }

  // ===== Livraisons =====
  livraisons(filtres: object = {}): Observable<Livraison[]> {
    return this.http.get<Livraison[]>(`${API}/livraisons`, { params: params(filtres) });
  }
  livraison(id: string): Observable<Livraison> {
    return this.http.get<Livraison>(`${API}/livraisons/${id}`);
  }
  suivi(id: string): Observable<{ evenements: Evenement[] }> {
    return this.http.get<{ evenements: Evenement[] }>(`${API}/livraisons/${id}/suivi`);
  }
  itineraire(id: string): Observable<Livraison['itineraire']> {
    return this.http.get<Livraison['itineraire']>(`${API}/livraisons/${id}/itineraire`);
  }
  creerLivraison(corps: object): Observable<Livraison> {
    return this.http.post<Livraison>(`${API}/livraisons`, corps);
  }
  modifierLivraison(id: string, corps: object): Observable<Livraison> {
    return this.http.put<Livraison>(`${API}/livraisons/${id}`, corps);
  }
  supprimerLivraison(id: string): Observable<unknown> {
    return this.http.delete(`${API}/livraisons/${id}`);
  }
  changerStatut(id: string, nouveauStatut: string, commentaire: string | null): Observable<unknown> {
    return this.http.patch(`${API}/livraisons/${id}/statut`, { nouveauStatut, commentaire });
  }
  confirmer(id: string, code: string): Observable<unknown> {
    return this.http.post(`${API}/livraisons/${id}/confirmation`, { code });
  }
  code(id: string): Observable<{ codeConfirmation?: string; code?: string }> {
    return this.http.get<{ codeConfirmation?: string; code?: string }>(`${API}/livraisons/${id}/code`);
  }
  reinitialiserTentatives(id: string): Observable<unknown> {
    return this.http.delete(`${API}/livraisons/${id}/tentatives`);
  }
  declarerIncident(id: string, type: string, commentaire: string): Observable<unknown> {
    return this.http.post(`${API}/livraisons/${id}/incidents`, { type, commentaire });
  }

  // ===== Affectations =====
  affectations(filtres: object = {}): Observable<Affectation[]> {
    return this.http.get<Affectation[]>(`${API}/affectations`, { params: params(filtres) });
  }
  affectation(id: string): Observable<Affectation> {
    return this.http.get<Affectation>(`${API}/affectations/${id}`);
  }
  affecterAutomatiquement(idLivraison: string): Observable<unknown> {
    return this.http.post(`${API}/livraisons/${idLivraison}/affectations/automatique`, null);
  }
  affecterManuellement(idLivraison: string, idVehicule: string): Observable<unknown> {
    return this.http.post(`${API}/livraisons/${idLivraison}/affectations/manuelle`, { idVehicule });
  }
  retirerAffectation(id: string): Observable<unknown> {
    return this.http.delete(`${API}/affectations/${id}`);
  }
}