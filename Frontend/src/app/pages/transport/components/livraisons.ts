import { Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';

import { TransportService, messageErreur } from '../../../services/transport/transport.service';
import { TransportState } from '../../../services/transport/transport-state.service';
import {
  Affectation, Evenement, Livraison, STATUTS_LIVRAISON, TYPES_EVENEMENT,
} from '../../../models/transport/transport.models';

const FORM_VIDE = {
  idCommande: null as number | null, idLot: null as number | null,
  idClient: null as number | null, idVendeur: null as number | null,
  quantiteKg: null as number | null, distanceKm: null as number | null,
  destination: '', datePrevue: '',
};

interface Detail { l: Livraison; evenements: Evenement[]; affectation: Affectation | null; }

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
        if (defiler) {
          setTimeout(() => this.detail?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
        }
      },
      error: e => this.erreur = 'Impossible de charger le suivi : ' + messageErreur(e),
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
      error: (e: HttpErrorResponse) => this.erreur = echec + ' : ' + messageErreur(e),
    });
  }

  affecterAuto(): void {
    this.executer(this.api.affecterAutomatiquement(this.courante!.l.id),
      'Véhicule affecté automatiquement.', 'Affectation impossible');
  }
  demarrer(): void {
    this.executer(this.api.changerStatut(this.courante!.l.id, 'EN_COURS', 'Départ du transport'),
      'Transport démarré.', 'Démarrage impossible');
  }
  annuler(): void {
    const motif = prompt("Motif de l'annulation (facultatif) :", '');
    if (motif === null) return;
    this.executer(this.api.changerStatut(this.courante!.l.id, 'ANNULEE', motif || null),
      'Livraison annulée.', 'Annulation impossible');
  }
  supprimer(): void {
    if (!confirm('Supprimer définitivement cette livraison ?')) return;
    const id = this.courante!.l.id;
    this.effacer();
    this.api.supprimerLivraison(id).subscribe({
      next: () => {
        this.courante = null;
        this.succes = 'Livraison supprimée.';
        this.state.toutRecharger();
      },
      error: e => this.erreur = 'Suppression impossible : ' + messageErreur(e),
    });
  }
  retirer(): void {
    const a = this.courante!.affectation;
    if (!a) { this.erreur = 'Aucune affectation active'; return; }
    this.executer(this.api.retirerAffectation(a.id),
      'Affectation retirée : la livraison redevient « Créée ».', 'Retrait impossible');
  }
  reinitialiser(): void {
    this.executer(this.api.reinitialiserTentatives(this.courante!.l.id),
      'Compteur de tentatives remis à zéro.', 'Opération impossible');
  }
  voirCode(): void {
    this.effacer();
    this.api.code(this.courante!.l.id).subscribe({
      next: r => this.code = r.codeConfirmation ?? r.code ?? '',
      error: e => this.erreur = 'Lecture du code impossible : ' + messageErreur(e),
    });
  }
  confirmerReception(): void {
    const code = this.codeSaisi.trim();
    if (!/^[0-9]{6}$/.test(code)) { this.erreur = 'Le code comporte 6 chiffres'; return; }
    this.executer(this.api.confirmer(this.courante!.l.id, code),
      'Réception confirmée : livraison terminée.', 'Code refusé', () => this.codeSaisi = '');
  }

  commencerModification(): void {
    const l = this.courante!.l;
    this.editId = l.id;
    this.form = {
      idCommande: l.idCommande, idLot: l.idLot, idClient: l.idClient, idVendeur: l.idVendeur ?? null,
      quantiteKg: l.quantiteKg, datePrevue: l.datePrevue,
      destination: l.itineraire?.destination ?? '', distanceKm: l.itineraire?.distanceKm ?? null,
    };
    this.formulaire?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
        this.succes = modification ? 'Livraison modifiée.' : 'Livraison créée.';
        this.state.toutRecharger();
        this.ouvrir(l.id);
      },
      error: e => this.erreur = 'Enregistrement impossible : ' + messageErreur(e),
    });
  }
}