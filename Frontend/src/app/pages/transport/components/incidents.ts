import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TransportService, messageErreur } from '../../../services/transport/transport.service';
import { TransportState } from '../../../services/transport/transport-state.service';
import {
  Livraison, STATUTS_LIVRAISON, TYPES_EVENEMENT, TYPES_INCIDENT,
} from '../../../models/transport/transport.models';

/** Déclaration et liste des incidents. */
@Component({
  selector: 'app-incidents',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './incidents.html',
})
export class IncidentsComponent {
  private readonly api = inject(TransportService);
  readonly state = inject(TransportState);

  readonly statuts = STATUTS_LIVRAISON;
  readonly types = TYPES_EVENEMENT;
  readonly typesIncident = TYPES_INCIDENT;

  idLivraison = '';
  type = 'RETARD';
  commentaire = '';
  filtre = '';
  envoi = false;
  succes = '';
  erreur = '';

  get concernees(): Livraison[] {
    return this.state.livraisons.filter(l => l.statut === 'AFFECTEE' || l.statut === 'EN_COURS');
  }
  // « Échec » n'est possible que si le transport a démarré
  get typesPossibles(): string[] {
    const l = this.concernees.find(x => x.id === this.idLivraison);
    return l?.statut === 'EN_COURS' ? TYPES_INCIDENT : ['RETARD', 'PRODUIT_ENDOMMAGE'];
  }
  get incidentsAffiches() {
    return this.state.incidents.filter(x => !this.filtre || x.e.type === this.filtre);
  }

  envoyer(): void {
    this.succes = '';
    this.erreur = '';
    const commentaire = this.commentaire.trim();
    if (!this.idLivraison) { this.erreur = 'Choisissez une livraison Affectée ou En cours.'; return; }
    if (!commentaire) { this.erreur = 'Le commentaire est obligatoire.'; return; }
    const type = this.typesPossibles.includes(this.type) ? this.type : 'RETARD';
    this.envoi = true;
    this.api.declarerIncident(this.idLivraison, type, commentaire).subscribe({
      next: () => {
        this.envoi = false;
        this.commentaire = '';
        this.succes = `✓ Incident « ${this.types[type]} » envoyé (${commentaire}).`;
        this.state.toutRecharger();
        this.state.ouvrirSuivi$.next(this.idLivraison);
      },
      error: e => {
        this.envoi = false;
        this.erreur = 'Envoi impossible : ' + messageErreur(e);
      },
    });
  }
}