import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TransportService, messageErreur } from '../../services/transport.service';
import { TransportState } from '../../services/transport-state.service';
import { Lot } from '../../models/transport.models';

/** Communication synchrone : Transport -> Exploitation (OpenFeign). */
@Component({
  selector: 'app-communication-lot',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './communication-lot.html',
})
export class CommunicationLotComponent {
  private readonly api = inject(TransportService);
  readonly state = inject(TransportState);

  idLot: number | null = null;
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