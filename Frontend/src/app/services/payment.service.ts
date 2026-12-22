import {
  Injectable,
  inject
} from '@angular/core';

import { HttpClient }
  from '@angular/common/http';

import { Observable } from 'rxjs';

import {
  PaymentRequest,
  PaymentResponse
} from '../models/payment';


@Injectable({
  providedIn: 'root'
})
export class PaymentService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    'http://localhost:8080/marche/api/payments';


  effectuerPayment(
    payment: PaymentRequest
  ): Observable<PaymentResponse> {

    return this.http.post<PaymentResponse>(
      this.apiUrl,
      payment
    );

  }


  getPaymentByCommande(
    commandeId: number,
    userId: number
  ): Observable<PaymentResponse> {

    return this.http.get<PaymentResponse>(

      `${this.apiUrl}/commande/${commandeId}`,

      {
        params: {
          userId: userId.toString()
        }
      }

    );

  }


  getPaymentsByClient(
    clientId: number
  ): Observable<PaymentResponse[]> {

    return this.http.get<PaymentResponse[]>(
      `${this.apiUrl}/client/${clientId}`
    );

  }


  getPaymentsByAgriculteur(
    agriculteurId: number
  ): Observable<PaymentResponse[]> {

    return this.http.get<PaymentResponse[]>(
      `${this.apiUrl}/agriculteur/${agriculteurId}`
    );

  }

}