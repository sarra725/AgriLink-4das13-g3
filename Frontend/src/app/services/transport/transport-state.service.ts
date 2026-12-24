import { Injectable, inject } from '@angular/core';
import { Subject, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { TransportService, messageErreur } from './transport.service';
import {
  Affectation, Evenement, Livraison, Transporteur, TYPES_INCIDENT, Vehicule,
} from '../../models/transport/transport.models';

/** Données partagées entre les sections de la page Transport. */
@Injectable()
export class TransportState {
  private readonly api = inject(TransportService);

  transporteurs: Transporteur[] = [];
  vehicules: Vehicule[] = [];
  livraisons: Livraison[] = [];
  affectations: Affectation[] = [];
  incidents: { e: Evenement; l: Livraison }[] = [];

  filtresLivraisons = { statut: '', date: '', idClient: null, idVendeur: null, idTransporteur: '' };
  filtresAffectations = { idLivraison: '', idVehicule: '' };

  erreurs = { flotte: '', livraisons: '', affectations: '', incidents: '' };

  /** Demande d'ouverture du suivi d'une livraison. */
  readonly ouvrirSuivi$ = new Subject<string>();

  nomTransporteur(t: Transporteur): string {
    return t.nomEntreprise?.trim() || 'Transporteur #' + (t.idUtilisateur ?? '?');
  }

  vehicule(id: string): Vehicule | undefined {
    return this.vehicules.find(v => v.id === id);
  }

  chargerFlotte(): void {
    this.api.transporteurs().subscribe({
      next: d => this.transporteurs = d ?? [],
      error: e => this.erreurs.flotte = 'Impossible de charger les transporteurs : ' + messageErreur(e),
    });
    this.api.vehicules().subscribe({
      next: d => this.vehicules = d ?? [],
      error: e => this.erreurs.flotte = 'Impossible de charger les véhicules : ' + messageErreur(e),
    });
  }

  chargerLivraisons(): void {
    this.api.livraisons(this.filtresLivraisons).subscribe({
      next: d => this.livraisons = d ?? [],
      error: (e: HttpErrorResponse) =>
        this.erreurs.livraisons = 'Impossible de charger les livraisons : ' + messageErreur(e),
    });
  }

  chargerAffectations(): void {
    this.api.affectations(this.filtresAffectations).subscribe({
      next: d => this.affectations = d ?? [],
      error: e => this.erreurs.affectations = 'Impossible de charger les affectations : ' + messageErreur(e),
    });
  }

  /** Les incidents sont lus dans le suivi de chaque livraison. */
  chargerIncidents(): void {
    this.erreurs.incidents = '';
    this.api.livraisons().pipe(
      switchMap(ls => ls.length
        ? forkJoin(ls.map(l => this.api.suivi(l.id).pipe(
            map(s => (s?.evenements ?? [])
              .filter(e => TYPES_INCIDENT.includes(e.type))
              .map(e => ({ e, l }))),
            catchError(() => of([])),
          )))
        : of([])),
    ).subscribe({
      next: groupes => this.incidents = groupes.flat()
        .sort((a, b) => String(b.e.dateHeureEvenement).localeCompare(String(a.e.dateHeureEvenement))),
      error: e => this.erreurs.incidents = 'Impossible de charger les incidents : ' + messageErreur(e),
    });
  }

  toutRecharger(): void {
    this.chargerFlotte();
    this.chargerLivraisons();
    this.chargerAffectations();
    this.chargerIncidents();
  }
}