import { Component, ElementRef, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';

import { TransportService, messageErreur } from '../../../services/transport/transport.service';
import { TransportState } from '../../../services/transport/transport-state.service';
import { STATUTS_VEHICULE, Transporteur, VALIDATIONS, Vehicule } from '../../../models/transport/transport.models';

const TRANSPORTEUR_VIDE = {
  prenom: '', nom: '', email: '', nomEntreprise: '', telephone: '',
  idUtilisateur: null as number | null, zones: '', disponible: true,
};
const VEHICULE_VIDE = {
  numeroImmatriculation: '', capaciteKg: null as number | null, statut: 'DISPONIBLE', transporteurId: '',
};

/** Gestion des transporteurs et des véhicules. */
@Component({
  selector: 'app-flotte',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './flotte.html',
})
export class FlotteComponent {
  private readonly api = inject(TransportService);
  readonly state = inject(TransportState);

  @ViewChild('formulaire') formulaire?: ElementRef<HTMLElement>;

  readonly validations = VALIDATIONS;
  readonly statuts = STATUTS_VEHICULE;
  readonly clesStatut = Object.keys(STATUTS_VEHICULE);

  onglet: 'transporteurs' | 'vehicules' = 'transporteurs';
  recherche = '';

  editT: string | null = null;
  formT = { ...TRANSPORTEUR_VIDE };
  editV: Vehicule | null = null;
  formV = { ...VEHICULE_VIDE };

  dispoDate = '';
  dispoKg: number | null = null;
  vehiculesFiltres: Vehicule[] | null = null;

  get nbDisponibles(): number {
    return this.state.vehicules.filter(v => v.statut === 'DISPONIBLE').length;
  }
  get capaciteTotale(): number {
    return this.state.vehicules.reduce((s, v) => s + (Number(v.capaciteKg) || 0), 0);
  }

  personne(t: Transporteur): string {
    return [[t.prenom, t.nom].filter(Boolean).join(' '), t.email].filter(Boolean).join(' · ');
  }

  get transporteursAffiches(): Transporteur[] {
    const q = this.recherche.toLowerCase();
    return this.state.transporteurs.filter(t =>
      `${this.state.nomTransporteur(t)} ${this.personne(t)} ${t.telephone} ${(t.zonesCouverture ?? []).join(' ')}`
        .toLowerCase().includes(q));
  }
  get vehiculesAffiches(): Vehicule[] {
    const q = this.recherche.toLowerCase();
    return (this.vehiculesFiltres ?? this.state.vehicules)
      .filter(v => `${v.numeroImmatriculation} ${v.statut}`.toLowerCase().includes(q));
  }

  private executer(appel: Observable<unknown>, echec: string, ensuite: () => void = () => {}): void {
    this.state.erreurs.flotte = '';
    appel.subscribe({
      next: () => {
        ensuite();
        this.vehiculesFiltres = null;
        this.state.chargerFlotte();
      },
      error: (e: HttpErrorResponse) => this.state.erreurs.flotte = echec + ' : ' + messageErreur(e),
    });
  }

  private defilerVersFormulaire(): void {
    this.formulaire?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ===== Transporteurs =====
  modifierT(t: Transporteur): void {
    this.editT = t.id;
    this.formT = {
      prenom: t.prenom ?? '', nom: t.nom ?? '', email: t.email ?? '',
      nomEntreprise: t.nomEntreprise, telephone: t.telephone, idUtilisateur: t.idUtilisateur,
      zones: (t.zonesCouverture ?? []).join(', '), disponible: t.disponible !== false,
    };
    this.defilerVersFormulaire();
  }

  annulerT(f: NgForm): void {
    this.editT = null;
    f.resetForm({ ...TRANSPORTEUR_VIDE });
    this.formT = { ...TRANSPORTEUR_VIDE };
  }

  enregistrerT(f: NgForm): void {
    const s = this.formT;
    const corps: Record<string, unknown> = {
      idUtilisateur: s.idUtilisateur,
      telephone: s.telephone,
      nomEntreprise: s.nomEntreprise.trim(),
      zonesCouverture: s.zones.split(',').map(z => z.trim()).filter(Boolean),
      disponible: s.disponible,
    };
    for (const champ of ['prenom', 'nom', 'email'] as const) {
      const valeur = (s[champ] ?? '').trim();
      if (valeur) corps[champ] = valeur;
    }
    const appel = this.editT
      ? this.api.modifierTransporteur(this.editT, corps)
      : this.api.creerTransporteur(corps);
    this.executer(appel, "Échec de l'enregistrement du transporteur", () => this.annulerT(f));
  }

  valider(t: Transporteur, statut: string): void {
    this.executer(this.api.validerTransporteur(t.id, statut), 'Échec de la validation du transporteur');
  }

  supprimerT(t: Transporteur): void {
    if (!confirm(`Supprimer le transporteur « ${this.state.nomTransporteur(t)} » ?`)) return;
    this.executer(this.api.supprimerTransporteur(t.id),
      'Suppression impossible (le transporteur a encore des véhicules ?)');
  }

  // ===== Véhicules =====
  modifierV(v: Vehicule): void {
    this.editV = v;
    this.formV = {
      numeroImmatriculation: v.numeroImmatriculation, capaciteKg: v.capaciteKg,
      statut: v.statut || 'DISPONIBLE', transporteurId: v.transporteurId ?? '',
    };
    this.defilerVersFormulaire();
  }

  annulerV(f: NgForm): void {
    this.editV = null;
    f.resetForm({ ...VEHICULE_VIDE });
    this.formV = { ...VEHICULE_VIDE };
  }

  enregistrerV(f: NgForm): void {
    const s = this.formV;
    let appel: Observable<unknown>;
    if (this.editV) {
      if (s.statut === 'AFFECTE' && this.editV.statut !== 'AFFECTE') {
        this.state.erreurs.flotte = "Le statut « Affecté » est géré automatiquement lors d'une affectation";
        return;
      }
      appel = this.api.modifierVehicule(this.editV.id, {
        transporteurId: this.editV.transporteurId,
        numeroImmatriculation: s.numeroImmatriculation,
        capaciteKg: s.capaciteKg,
        statut: s.statut,
      });
    } else {
      if (!s.transporteurId) {
        this.state.erreurs.flotte = 'Choisissez un transporteur pour ce véhicule';
        return;
      }
      appel = this.api.creerVehicule({
        transporteurId: s.transporteurId,
        numeroImmatriculation: s.numeroImmatriculation,
        capaciteKg: s.capaciteKg,
      });
    }
    this.executer(appel, "Échec de l'enregistrement du véhicule (immatriculation déjà utilisée ?)",
      () => this.annulerV(f));
  }

  supprimerV(v: Vehicule): void {
    if (!confirm(`Supprimer le véhicule « ${v.numeroImmatriculation} » ?`)) return;
    this.executer(this.api.supprimerVehicule(v.id),
      'Suppression impossible (véhicule affecté à une livraison ?)');
  }

  rechercherDisponibles(): void {
    this.state.erreurs.flotte = '';
    if (!this.dispoDate) {
      this.state.erreurs.flotte = 'Choisissez une date';
      return;
    }
    this.api.vehiculesDisponibles(this.dispoDate, this.dispoKg).subscribe({
      next: r => this.vehiculesFiltres = r ?? [],
      error: e => this.state.erreurs.flotte = 'Recherche impossible : ' + messageErreur(e),
    });
  }
}