import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { TransportService, messageErreur } from '../../../services/transport/transport.service';
import { TransportState } from '../../../services/transport/transport-state.service';
import { Livraison, STATUTS_VEHICULE, Vehicule } from '../../../models/transport/transport.models';

/** Liste des affectations et affectation manuelle. */
@Component({
  selector: 'app-affectations',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './affectations.html',
})
export class AffectationsComponent {
  private readonly api = inject(TransportService);
  readonly state = inject(TransportState);
  readonly statutsVehicule = STATUTS_VEHICULE;

  idLivraison = '';
  idVehicule = '';
  succes = '';
  erreur = '';

  get libres(): Livraison[] {
    return this.state.livraisons.filter(l => l.statut === 'CREEE');
  }
  get utilisables(): Vehicule[] {
    return this.state.vehicules.filter(v => v.statut !== 'EN_MAINTENANCE');
  }

  private executer(appel: Observable<unknown>, succes: string, echec: string): void {
    this.succes = '';
    this.erreur = '';
    appel.subscribe({
      next: () => {
        this.succes = succes;
        this.idLivraison = '';
        this.state.toutRecharger();
      },
      error: (e: HttpErrorResponse) => this.erreur = echec + ' : ' + messageErreur(e),
    });
  }

  affecter(): void {
    if (!this.idLivraison) { this.erreur = 'Choisissez une livraison « Créée »'; return; }
    if (!this.idVehicule) { this.erreur = 'Choisissez un véhicule'; return; }
    this.executer(this.api.affecterManuellement(this.idLivraison, this.idVehicule),
      'Affectation manuelle créée.', 'Affectation impossible');
  }

  retirer(id: string): void {
    if (!confirm('Retirer cette affectation ? La livraison redeviendra « Créée ».')) return;
    this.executer(this.api.retirerAffectation(id), 'Affectation retirée.', 'Retrait impossible');
  }
}