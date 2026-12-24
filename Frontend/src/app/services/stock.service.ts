import { Injectable, inject } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { LotResponse } from '../models/lot';

@Injectable({
  providedIn: 'root'
})
export class StockService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:8080/marche/api/stock';

  // ==================== AVAILABLE LOTS ====================

  getAvailableLots(): Observable<LotResponse[]> {

    return this.http.get<LotResponse[]>(
      `${this.apiUrl}/lots`
    );

  }

  // ==================== LOT DETAILS ====================

  getLotById(id: number): Observable<LotResponse> {

    return this.http.get<LotResponse>(
      `${this.apiUrl}/lots/${id}`
    );

  }

}