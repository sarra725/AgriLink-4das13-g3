// import { Injectable, inject } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { Observable } from 'rxjs';
// import { API } from './api.config';
// import {
//   Transporteur, TransporteurRequest, Vehicule, VehiculeRequest,
// } from './transport.models';

// @Injectable({ providedIn: 'root' })
// export class TransportService {
//   private http = inject(HttpClient);

//   // ---- Transporteurs ----
//   listTransporteurs(): Observable<Transporteur[]> {
//     return this.http.get<Transporteur[]>(API.transporteurs);
//   }
//   createTransporteur(req: TransporteurRequest): Observable<Transporteur> {
//     return this.http.post<Transporteur>(API.transporteurs, req);
//   }
//   updateTransporteur(id: string, req: TransporteurRequest): Observable<Transporteur> {
//     return this.http.put<Transporteur>(`${API.transporteurs}/${id}`, req);
//   }
//   deleteTransporteur(id: string): Observable<void> {
//     return this.http.delete<void>(`${API.transporteurs}/${id}`);
//   }

//   // ---- Véhicules ----
//   listVehicules(): Observable<Vehicule[]> {
//     return this.http.get<Vehicule[]>(API.vehicules);
//   }
//   createVehicule(req: VehiculeRequest): Observable<Vehicule> {
//     return this.http.post<Vehicule>(API.vehicules, req);
//   }
//   updateVehicule(id: string, req: VehiculeRequest): Observable<Vehicule> {
//     return this.http.put<Vehicule>(`${API.vehicules}/${id}`, req);
//   }
//   deleteVehicule(id: string): Observable<void> {
//     return this.http.delete<void>(`${API.vehicules}/${id}`);
//   }
// }