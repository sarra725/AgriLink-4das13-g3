import {
  Injectable,
  inject
} from '@angular/core';

import { HttpClient }
  from '@angular/common/http';

import { Observable } from 'rxjs';

import { CarteBancaireResponse }
  from '../models/carte-bancaire';


@Injectable({
  providedIn: 'root'
})
export class CarteBancaireService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:8080/marche/api/cartes';


  getCartesByClient(
    clientId: number
  ): Observable<CarteBancaireResponse[]> {

    return this.http.get<CarteBancaireResponse[]>(
      `${this.apiUrl}/client/${clientId}`
    );

  }

}