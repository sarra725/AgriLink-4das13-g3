import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TransportService, messageErreur } from '../../../services/transport/transport.service';
import { Lot } from '../../../models/transport/transport.models';

/** Communication synchrone : Transport -> Exploitation (OpenFeign). */
@Component({
  selector: 'app-communication-lot',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './communication-lot.html',
})
export class CommunicationLotComponent {
  private readonly api = inject(TransportService);

  idLot: number | null = 1;
  lot: Lot | null = null;
  erreur = '';
  enCours = false;

  appeler(): void {
    if (!this.idLot) return;
    this.lot = null;
    this.erreur = '';
    this.enCours = true;
    this.api.lot(this.idLot).subscribe({
      next: lot => { this.lot = lot; this.enCours = false; },
      error: e => { this.erreur = messageErreur(e); this.enCours = false; },
    });
  }
}