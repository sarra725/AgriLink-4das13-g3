import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { TransportService, messageErreur } from '../../services/transport.service';
import { TransportState } from '../../services/transport-state.service';
import { Livraison, STATUTS_VEHICULE, Vehicule } from '../../models/transport.models';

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
      error: (e: HttpErrorResponse) => this.erreur = echec + ': ' + messageErreur(e),
    });
  }

  affecter(): void {
    if (!this.idLivraison) { this.erreur = 'Choose a “Created” delivery'; return; }
    if (!this.idVehicule) { this.erreur = 'Choose a vehicle'; return; }
    this.executer(this.api.affecterManuellement(this.idLivraison, this.idVehicule),
      'Manual assignment created.', 'Assignment failed');
  }

  retirer(id: string): void {
    if (!confirm('Remove this assignment? The delivery will be “Created” again.')) return;
    this.executer(this.api.retirerAffectation(id), 'Assignment removed.', 'Unable to remove');
  }
}