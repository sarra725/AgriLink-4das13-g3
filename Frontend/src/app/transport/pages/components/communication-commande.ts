import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TransportService, messageErreur } from '../../services/transport.service';
import { TransportState } from '../../services/transport-state.service';
import { Commande } from '../../models/transport.models';

/** Communication synchrone 2 : Transport -> Marché (OpenFeign). */
@Component({
  selector: 'app-communication-commande',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './communication-commande.html',
})
export class CommunicationCommandeComponent {
  private readonly api = inject(TransportService);
  private readonly state = inject(TransportState);

  idCommande: number | null = 1;
  datePrevue = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  commande: Commande | null = null;
  erreur = '';
  succes = '';
  enCours = false;

  appeler(): void {
    if (!this.idCommande) return;
    this.commande = null;
    this.erreur = '';
    this.succes = '';
    this.enCours = true;
    this.api.commande(this.idCommande).subscribe({
      next: c => { this.commande = c; this.enCours = false; },
      error: e => { this.erreur = messageErreur(e); this.enCours = false; },
    });
  }

  // Crée la livraison avec les informations reçues du Marché
  creer(): void {
    const c = this.commande;
    if (!c) return;
    this.erreur = '';
    this.succes = '';
    this.api.creerLivraison({
      idCommande: c.idCommande,
      idLot: c.idLot,
      idClient: c.idClient,
      idVendeur: c.idVendeur,
      quantiteKg: c.quantiteKg,
      destination: c.adresseLivraison,
      datePrevue: this.datePrevue,
    }).subscribe({
      next: l => {
        this.succes = `Delivery created (${l.itineraire?.distanceKm} km)`;
        this.state.chargerLivraisons();
      },
      error: e => { this.erreur = messageErreur(e); },
    });
  }
}