import {
  Injectable,
  inject
} from '@angular/core';

import {
  HttpClient
} from '@angular/common/http';

import {
  Observable
} from 'rxjs';

import {
  SuiviCommandeResponse
} from '../models/suivi-livraison';

@Injectable({
  providedIn: 'root'
})

export class SuiviLivraisonService {

  // ==================== CONFIGURATION ====================

  private readonly http =
    inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:8080/marche/api/commandes';

  // ==================== ORDER TRACKING ====================

  getSuiviCommande(
    commandeId: number
  ): Observable<SuiviCommandeResponse | null> {

    return this.http.get<SuiviCommandeResponse | null>(

      `${this.apiUrl}/${commandeId}/suivi-livraison`

    );

  }

}