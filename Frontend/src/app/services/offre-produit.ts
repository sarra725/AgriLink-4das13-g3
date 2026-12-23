import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  OffreProduit,
  OffreProduitRequest
} from '../models/offre-produit';

@Injectable({
  providedIn: 'root'
})
export class OffreProduitService {

  private http = inject(HttpClient);

  private apiUrl = 'http://localhost:8080/marche/api/offres';

  // CLIENT : récupérer tous les produits
  getAllOffres(): Observable<OffreProduit[]> {
    return this.http.get<OffreProduit[]>(this.apiUrl);
  }

  // AGRICULTEUR : récupérer uniquement ses produits
  getOffresByAgriculteur(
    agriculteurId: number
  ): Observable<OffreProduit[]> {

    return this.http.get<OffreProduit[]>(
      `${this.apiUrl}/agriculteur/${agriculteurId}`
    );
  }
publierOffre(
  request: OffreProduitRequest
): Observable<OffreProduit> {

  return this.http.post<OffreProduit>(
    this.apiUrl,
    request
  );

}
modifierOffre(
  idOffre: number,
  request: OffreProduitRequest
): Observable<OffreProduit> {

  return this.http.put<OffreProduit>(
    `${this.apiUrl}/${idOffre}`,
    request
  );

}

supprimerOffre(
  idOffre: number,
  agriculteurId: number
): Observable<void> {

  return this.http.delete<void>(
    `${this.apiUrl}/${idOffre}`,
    {
      params: {
        agriculteurId: agriculteurId.toString()
      }
    }
  );

}

modifierStock(
  idOffre: number,
  agriculteurId: number,
  quantite: number
): Observable<OffreProduit> {

  return this.http.patch<OffreProduit>(
    `${this.apiUrl}/${idOffre}/stock`,
    null,
    {
      params: {
        agriculteurId: agriculteurId.toString(),
        quantite: quantite.toString()
      }
    }
  );

}


desactiverOffre(
  idOffre: number,
  agriculteurId: number
): Observable<OffreProduit> {

  return this.http.patch<OffreProduit>(
    `${this.apiUrl}/${idOffre}/desactiver`,
    null,
    {
      params: {
        agriculteurId: agriculteurId.toString()
      }
    }
  );

}

activerOffre(
  idOffre: number,
  agriculteurId: number
): Observable<OffreProduit> {

  return this.http.patch<OffreProduit>(
    `${this.apiUrl}/${idOffre}/activer`,
    null,
    {
      params: {
        agriculteurId: agriculteurId.toString()
      }
    }
  );

}

getOffresDisponibles(): Observable<OffreProduit[]> {

  return this.http.get<OffreProduit[]>(
    `${this.apiUrl}/disponibles`
  );

}

uploadProductImage(
  file: File
): Observable<{ imageUrl: string }> {

  const formData = new FormData();

  formData.append('file', file);

  return this.http.post<{ imageUrl: string }>(

    `${this.apiUrl}/upload-image`,

    formData

  );

}


}