import {
  Injectable,
  inject
} from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import {
  CarteBancaireRequest,
  CarteBancaireResponse
} from '../models/carte-bancaire';

@Injectable({

  providedIn: 'root'

})

export class CarteBancaireService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =

    'http://localhost:8080/marche/api/cartes';

  // ==================== ADD CARD ====================

  ajouterCarte(

    carte: CarteBancaireRequest

  ): Observable<CarteBancaireResponse> {

    return this.http.post<CarteBancaireResponse>(

      this.apiUrl,

      carte

    );

  }

  // ==================== GET CARD BY ID ====================

  getCarteById(

    id: number

  ): Observable<CarteBancaireResponse> {

    return this.http.get<CarteBancaireResponse>(

      `${this.apiUrl}/${id}`

    );

  }

  // ==================== GET CLIENT CARDS ====================

  getCartesByClient(

    clientId: number

  ): Observable<CarteBancaireResponse[]> {

    return this.http.get<CarteBancaireResponse[]>(

      `${this.apiUrl}/client/${clientId}`

    );

  }

  // ==================== UPDATE CARD ====================

  modifierCarte(

    id: number,

    carte: CarteBancaireRequest

  ): Observable<CarteBancaireResponse> {

    return this.http.put<CarteBancaireResponse>(

      `${this.apiUrl}/${id}`,

      carte

    );

  }

  // ==================== DELETE CARD ====================

  supprimerCarte(

    id: number

  ): Observable<void> {

    return this.http.delete<void>(

      `${this.apiUrl}/${id}`

    );

  }

}