import { Component, ElementRef, ViewChild, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, map, of, switchMap } from 'rxjs';

import { TransportService, messageErreur } from '../../services/transport.service';
import { TransportState } from '../../services/transport-state.service';
import { STATUTS_VEHICULE, Transporteur, VALIDATIONS, Vehicule } from '../../models/transport.models';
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
  private readonly http = inject(HttpClient);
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

  /** Compte connecté : la page ne montre que SON profil et SES véhicules. */
  monId: number | null = null;

  dispoDate = '';
  dispoKg: number | null = null;
  vehiculesFiltres: Vehicule[] | null = null;

  constructor() {
    this.http.get<{ id: number }>('http://localhost:8080/auth/api/auth/myProfile').subscribe({
      next: u => this.monId = u.id,
      error: () => this.state.erreurs.flotte = 'Unable to read your account. Please log in again.',
    });
  }

  get mesProfils(): Transporteur[] {
    return this.state.transporteurs.filter(t => t.idUtilisateur === this.monId);
  }
  get mesVehicules(): Vehicule[] {
    return this.state.vehicules.filter(v => this.estAMoi(v));
  }
  private estAMoi(v: Vehicule): boolean {
    return this.mesProfils.some(t => t.id === v.transporteurId);
  }

  get nbDisponibles(): number {
    return this.mesVehicules.filter(v => v.statut === 'DISPONIBLE').length;
  }
  get capaciteTotale(): number {
    return this.mesVehicules.reduce((s, v) => s + (Number(v.capaciteKg) || 0), 0);
  }

  personne(t: Transporteur): string {
    return [[t.prenom, t.nom].filter(Boolean).join(' '), t.email].filter(Boolean).join(' · ');
  }

  get transporteursAffiches(): Transporteur[] {
    const q = this.recherche.toLowerCase();
    return this.mesProfils.filter(t =>
      `${this.state.nomTransporteur(t)} ${this.personne(t)} ${t.telephone} ${(t.zonesCouverture ?? []).join(' ')}`
        .toLowerCase().includes(q));
  }
  get vehiculesAffiches(): Vehicule[] {
    const q = this.recherche.toLowerCase();
    return (this.vehiculesFiltres ?? this.state.vehicules)
      .filter(v => this.estAMoi(v))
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
      error: (e: HttpErrorResponse) => this.state.erreurs.flotte = echec + ': ' + messageErreur(e),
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
      telephone: s.telephone,
      nomEntreprise: s.nomEntreprise.trim(),
      zonesCouverture: s.zones.split(',').map(z => z.trim()).filter(Boolean),
      disponible: s.disponible,
    };
    for (const champ of ['prenom', 'nom', 'email'] as const) {
      const valeur = (s[champ] ?? '').trim();
      if (valeur) corps[champ] = valeur;
    }
    // Le numéro du compte n'est plus saisi : en création, on le lit dans le profil connecté
    const idCompte = this.editT
      ? of(s.idUtilisateur)
      : this.http.get<{ id: number }>('http://localhost:8080/auth/api/auth/myProfile').pipe(map(u => u.id));
    const appel = idCompte.pipe(switchMap(idUtilisateur => this.editT
      ? this.api.modifierTransporteur(this.editT, { ...corps, idUtilisateur })
      : this.api.creerTransporteur({ ...corps, idUtilisateur })));
    this.executer(appel, 'Unable to save the transporter', () => this.annulerT(f));
  }

  supprimerT(t: Transporteur): void {
    if (!confirm(`Delete the transporter “${this.state.nomTransporteur(t)}”?`)) return;
    this.executer(this.api.supprimerTransporteur(t.id),
      'Unable to delete (does the transporter still have vehicles?)');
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
        this.state.erreurs.flotte = 'The “Assigned” status is set automatically by an assignment';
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
        this.state.erreurs.flotte = 'Choose a transporter for this vehicle';
        return;
      }
      appel = this.api.creerVehicule({
        transporteurId: s.transporteurId,
        numeroImmatriculation: s.numeroImmatriculation,
        capaciteKg: s.capaciteKg,
      });
    }
    this.executer(appel, 'Unable to save the vehicle (registration number already used?)',
      () => this.annulerV(f));
  }

  supprimerV(v: Vehicule): void {
    if (!confirm(`Delete the vehicle “${v.numeroImmatriculation}”?`)) return;
    this.executer(this.api.supprimerVehicule(v.id),
      'Unable to delete (is the vehicle assigned to a delivery?)');
  }

  rechercherDisponibles(): void {
    this.state.erreurs.flotte = '';
    if (!this.dispoDate) {
      this.state.erreurs.flotte = 'Choose a date';
      return;
    }
    this.api.vehiculesDisponibles(this.dispoDate, this.dispoKg).subscribe({
      next: r => this.vehiculesFiltres = r ?? [],
      error: e => this.state.erreurs.flotte = 'Search failed: ' + messageErreur(e),
    });
  }
}