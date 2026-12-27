import { Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { TransportService, messageErreur } from '../../services/transport.service';
import { TransportState } from '../../services/transport-state.service';
import {
  Affectation, Commande, Evenement, Livraison, Lot, STATUTS_LIVRAISON, TYPES_EVENEMENT,
} from '../../models/transport.models';

const FORM_VIDE = {
  idCommande: null as number | null, idLot: null as number | null,
  idClient: null as number | null, idVendeur: null as number | null,
  quantiteKg: null as number | null, distanceKm: null as number | null,
  destination: '', datePrevue: '',
};

interface Detail {
  l: Livraison; evenements: Evenement[]; affectation: Affectation | null;
  lot?: Lot; erreurLot?: string;                 // reçu d'Exploitation
  commande?: Commande; erreurCommande?: string;  // reçu du Marché
}

/** Livraisons : liste, création, suivi et confirmation. */
@Component({
  selector: 'app-livraisons',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './livraisons.html',
})
export class LivraisonsComponent implements OnDestroy {
  private readonly api = inject(TransportService);
  readonly state = inject(TransportState);

  @ViewChild('detail') detail?: ElementRef<HTMLElement>;
  @ViewChild('formulaire') formulaire?: ElementRef<HTMLElement>;

  readonly statuts = STATUTS_LIVRAISON;
  readonly clesStatut = Object.keys(STATUTS_LIVRAISON);
  readonly types = TYPES_EVENEMENT;

  courante: Detail | null = null;
  form = { ...FORM_VIDE };
  editId: string | null = null;
  idRecherche = '';
  codeSaisi = '';
  code = '';
  succes = '';
  erreur = '';

  private readonly abonnement = this.state.ouvrirSuivi$.subscribe(id => this.ouvrir(id));

  ngOnDestroy(): void {
    this.abonnement.unsubscribe();
  }

  nombre(statut: string): number {
    return this.state.livraisons.filter(l => l.statut === statut).length;
  }
  duree(minutes?: number): string {
    if (minutes == null) return '—';
    return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
  }
  dateHeure(d: string): string {
    return d ? d.replace('T', ' ').substring(0, 16) : '—';
  }

  private effacer(): void {
    this.succes = '';
    this.erreur = '';
    this.state.erreurs.livraisons = '';
  }

  ouvrir(id: string, defiler = true): void {
    id = id.trim();
    if (!id) return;
    this.code = '';
    forkJoin({
      l: this.api.livraison(id),
      suivi: this.api.suivi(id),
      affectations: this.api.affectations({ idLivraison: id }),
      itineraire: this.api.itineraire(id),
    }).pipe(
      switchMap(r => {
        const l = { ...r.l, itineraire: r.itineraire ?? r.l.itineraire };
        const evenements = r.suivi?.evenements ?? [];
        const active = r.affectations.find(a => a.actif);
        if (!active) return of({ l, evenements, affectation: null });
        return this.api.affectation(active.id).pipe(map(affectation => ({ l, evenements, affectation })));
      }),
    ).subscribe({
      next: detail => {
        this.courante = detail;
        this.chargerInfosServices(detail);
        if (defiler) {
          setTimeout(() => this.detail?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
        }
      },
      error: e => this.erreur = 'Unable to load tracking: ' + messageErreur(e),
    });
  }

  // Communications synchrones (OpenFeign) : lancées à l'ouverture du suivi.
  // Si un service est arrêté, seul son bloc affiche un message.
  private chargerInfosServices(d: Detail): void {
    // 1) Transport -> Exploitation : où et quoi charger
    this.api.lot(d.l.idLot).subscribe({
      next: lot => d.lot = lot,
      error: e => d.erreurLot = messageErreur(e),
    });
    // 2) Transport -> Marché : état de la commande
    this.api.commande(d.l.idCommande).subscribe({
      next: commande => d.commande = commande,
      error: e => d.erreurCommande = messageErreur(e),
    });
  }

  private executer(appel: Observable<unknown>, succes: string, echec: string, ensuite?: () => void): void {
    this.effacer();
    appel.subscribe({
      next: () => {
        this.succes = succes;
        ensuite?.();
        this.state.toutRecharger();
        if (this.courante) this.ouvrir(this.courante.l.id, false);
      },
      error: (e: HttpErrorResponse) => this.erreur = echec + ': ' + messageErreur(e),
    });
  }

  demarrer(): void {
    this.executer(this.api.changerStatut(this.courante!.l.id, 'EN_COURS', 'Transport departure'),
      'Transport started.', 'Unable to start');
  }
  supprimer(): void {
    if (!confirm('Permanently delete this delivery?')) return;
    const id = this.courante!.l.id;
    this.effacer();
    this.api.supprimerLivraison(id).subscribe({
      next: () => {
        this.courante = null;
        this.succes = 'Delivery deleted.';
        this.state.toutRecharger();
      },
      error: e => this.erreur = 'Unable to delete: ' + messageErreur(e),
    });
  }
  voirCode(): void {
    this.effacer();
    this.api.code(this.courante!.l.id).subscribe({
      next: r => this.code = r.codeConfirmation ?? r.code ?? '',
      error: e => this.erreur = 'Unable to read the code: ' + messageErreur(e),
    });
  }
  confirmerReception(): void {
    const code = this.codeSaisi.trim();
    if (!/^[0-9]{6}$/.test(code)) { this.erreur = 'The code has 6 digits'; return; }
    this.executer(this.api.confirmer(this.courante!.l.id, code),
      'Receipt confirmed: delivery completed.', 'Code rejected', () => this.codeSaisi = '');
  }

  commencerModification(): void {
    const l = this.courante!.l;
    this.editId = l.id;
    this.form = {
      idCommande: l.idCommande, idLot: l.idLot, idClient: l.idClient, idVendeur: l.idVendeur ?? null,
      quantiteKg: l.quantiteKg, datePrevue: l.datePrevue,
      destination: l.itineraire?.destination ?? '', distanceKm: l.itineraire?.distanceKm ?? null,
    };
    // le formulaire est caché : on attend qu'il s'affiche avant de défiler
    setTimeout(() => this.formulaire?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }
  annulerModification(f: NgForm): void {
    this.editId = null;
    f.resetForm({ ...FORM_VIDE });
    this.form = { ...FORM_VIDE };
  }

  enregistrer(f: NgForm): void {
    this.effacer();
    const s = this.form;
    const modification = !!this.editId;
    const appel = modification
      ? this.api.modifierLivraison(this.editId!, {
          quantiteKg: s.quantiteKg, datePrevue: s.datePrevue,
          destination: s.destination, distanceKm: s.distanceKm,
        })
      : this.api.creerLivraison({ ...s });
    appel.subscribe({
      next: l => {
        this.annulerModification(f);
        this.succes = modification ? 'Delivery updated.' : 'Delivery created.';
        this.state.toutRecharger();
        this.ouvrir(l.id);
      },
      error: e => this.erreur = 'Unable to save: ' + messageErreur(e),
    });
  }
}