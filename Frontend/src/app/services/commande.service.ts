import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  CommandeRequest,
  CommandeResponse
} from '../models/commande';
import { StatutCommande } from '../enumeration/statut-commande';

@Injectable({
  providedIn: 'root'
})
export class CommandeService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:8080/marche/api/commandes';

  passerCommande(
    commande: CommandeRequest
  ): Observable<CommandeResponse> {

    return this.http.post<CommandeResponse>(
      this.apiUrl,
      commande
    );
  }

  getCommandeById(
    id: number
  ): Observable<CommandeResponse> {

    return this.http.get<CommandeResponse>(
      `${this.apiUrl}/${id}`
    );
  }

  getCommandesByClient(
    clientId: number
  ): Observable<CommandeResponse[]> {

    return this.http.get<CommandeResponse[]>(
      `${this.apiUrl}/client/${clientId}`
    );
  }

  getCommandesByAgriculteur(
    agriculteurId: number
  ): Observable<CommandeResponse[]> {

    return this.http.get<CommandeResponse[]>(
      `${this.apiUrl}/agriculteur/${agriculteurId}`
    );
  }

  accepterCommande(
    id: number
  ): Observable<CommandeResponse> {

    return this.http.patch<CommandeResponse>(
      `${this.apiUrl}/${id}/accepter`,
      null
    );
  }

  refuserCommande(
    id: number
  ): Observable<CommandeResponse> {

    return this.http.patch<CommandeResponse>(
      `${this.apiUrl}/${id}/refuser`,
      null
    );
  }

  annulerCommande(
    id: number
  ): Observable<CommandeResponse> {

    return this.http.patch<CommandeResponse>(
      `${this.apiUrl}/${id}/annuler`,
      null
    );
  }

  modifierStatut(
  id: number,
  statut: StatutCommande
): Observable<CommandeResponse> {

  return this.http.patch<CommandeResponse>(

    `${this.apiUrl}/${id}/statut`,

    null,

    {
      params: {
        statut: statut
      }
    }

  );

}
}