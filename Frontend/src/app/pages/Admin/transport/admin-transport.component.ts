import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin } from 'rxjs';
import { AdminApiService, AuthUser } from '../admin-api.service';
import {
    Affectation, AdminTransportService, Livraison, StatutLivraison, StatutValidation, StatutVehicule, Suivi, Transporteur, Vehicule,
} from './admin-transport.service';

type Onglet = 'assign' | 'deliveries' | 'carriers' | 'fleet';

/** Section « Transport » de l'espace admin : validation des transporteurs, affectation des livraisons, flotte. */
@Component({
    selector: 'ag-admin-transport',
    standalone: true,
    imports: [FormsModule, DecimalPipe, DatePipe],
    template: `
<section class="tr-heading">
  <div><h1>Transport</h1><p>Transport microservice · carrier validation, delivery assignment and fleet</p></div>
  <button type="button" class="tr-btn" (click)="charger()" [disabled]="chargement">{{ chargement ? 'Loading…' : '↻ Refresh' }}</button>
</section>

@if (erreur) { <div class="tr-alert tr-error" role="alert">{{ erreur }}<button type="button" (click)="erreur = ''">×</button></div> }
@if (notice) { <div class="tr-alert tr-ok" role="status">{{ notice }}<button type="button" (click)="notice = ''">×</button></div> }

<div class="tr-kpis">
  <button type="button" class="tr-card" [class.tr-card-alert]="aAffecter.length > 0" (click)="onglet = 'assign'"><small>To assign</small><strong>{{ aAffecter.length }}</strong><span>deliveries without vehicle</span></button>
  <button type="button" class="tr-card" (click)="filtreStatut = 'EN_COURS'; onglet = 'deliveries'"><small>In transit</small><strong>{{ compte('EN_COURS') + compte('AFFECTEE') }}</strong><span>{{ compte('AFFECTEE') }} assigned · {{ compte('EN_COURS') }} on the road</span></button>
  <button type="button" class="tr-card" (click)="filtreStatut = 'LIVREE'; onglet = 'deliveries'"><small>Delivered</small><strong>{{ compte('LIVREE') }}</strong><span>{{ tauxLivraison | number: '1.0-1' }}% completion · {{ compte('ECHOUEE') }} failed</span></button>
  <button type="button" class="tr-card" [class.tr-card-alert]="enAttente.length > 0" (click)="onglet = 'carriers'"><small>Carriers to validate</small><strong>{{ enAttente.length }}</strong><span>{{ transporteursValides }} validated of {{ transporteurs.length }}</span></button>
  <button type="button" class="tr-card" (click)="onglet = 'fleet'"><small>Fleet</small><strong>{{ vehicules.length }}</strong><span>{{ compteVehicules('DISPONIBLE') }} available · {{ compteVehicules('EN_MAINTENANCE') }} in maintenance</span></button>
</div>

<nav class="tr-tabs" aria-label="Transport sections">
  <button type="button" [class.tr-current]="onglet === 'assign'" (click)="onglet = 'assign'">To assign ({{ aAffecter.length }})</button>
  <button type="button" [class.tr-current]="onglet === 'deliveries'" (click)="onglet = 'deliveries'">All deliveries ({{ livraisons.length }})</button>
  <button type="button" [class.tr-current]="onglet === 'carriers'" (click)="onglet = 'carriers'">Carriers ({{ transporteurs.length }})</button>
  <button type="button" [class.tr-current]="onglet === 'fleet'" (click)="onglet = 'fleet'">Fleet ({{ vehicules.length }})</button>
</nav>

<!-- ===== Livraisons à affecter ===== -->
@if (onglet === 'assign') {
    <section class="tr-card tr-panel">
        <h2>Deliveries waiting for a vehicle</h2>
        <p>Automatic: the service picks a validated, available carrier covering the destination. Manual: you choose the vehicle.</p>
        <div class="tr-scroll"><table class="tr-table">
            <thead><tr><th>Client</th><th>Route</th><th class="tr-num">Quantity</th><th>Planned</th><th>Farmer</th><th></th></tr></thead>
            <tbody>
                @for (l of aAffecter; track l.id) {
                    <tr>
                        <td><strong>{{ nom(l.idClient) }}</strong></td>
                        <td class="tr-route">{{ l.itineraire?.origine || '—' }} → {{ l.itineraire?.destination || '—' }}
                            @if (l.itineraire?.distanceKm) { <div class="tr-muted">{{ l.itineraire?.distanceKm | number: '1.0-0' }} km · {{ l.coutEstime | number: '1.0-3' }} DT</div> }</td>
                        <td class="tr-num">{{ l.quantiteKg | number: '1.0-1' }} kg</td>
                        <td class="tr-nowrap">{{ l.datePrevue | date: 'dd/MM/yyyy' }}</td>
                        <td>{{ nom(l.idVendeur) }}</td>
                        <td class="tr-actions">
                            <button type="button" class="tr-btn tr-primary" [disabled]="enCours" (click)="affecterAuto(l)">Auto-assign</button>
                            <button type="button" class="tr-btn" [disabled]="enCours" (click)="ouvrirAffectation(l)">Choose vehicle</button>
                        </td>
                    </tr>
                } @empty { <tr><td colspan="6" class="tr-empty">{{ chargement ? 'Loading…' : 'Every delivery has a vehicle.' }}</td></tr> }
            </tbody>
        </table></div>
    </section>
}
<!-- ===== Toutes les livraisons ===== -->
@if (onglet === 'deliveries') {
  <section class="tr-card tr-panel">
    <div class="tr-panel-head">
      <h2>All deliveries</h2>
      <select [(ngModel)]="filtreStatut" aria-label="Filter by status"><option value="">All statuses</option>@for (s of statutsLivraison; track s) { <option [value]="s">{{ libelleLivraison(s) }}</option> }</select>
    </div>
    <div class="tr-scroll"><table class="tr-table">
      <thead><tr><th>Client</th><th>Destination</th><th class="tr-num">Quantity</th><th>Planned</th><th>Vehicle / carrier</th><th>Status</th><th></th></tr></thead>
      <tbody>
        @for (l of livraisonsFiltrees; track l.id) {
          <tr>
              <td><strong>{{ nom(l.idClient) }}</strong></td>
              <td class="tr-route">{{ l.itineraire?.destination || '—' }}</td>
            <td class="tr-num">{{ l.quantiteKg | number: '1.0-1' }} kg</td>
            <td class="tr-nowrap">{{ l.datePrevue | date: 'dd/MM/yyyy' }}</td>
            <td>@if (vehiculeDe(l); as v) { {{ v.numeroImmatriculation }}<div class="tr-muted">{{ entreprise(v.transporteurId) }}</div> } @else { — }</td>
            <td><span class="tr-badge" [class]="'tr-badge tr-' + l.statut">{{ libelleLivraison(l.statut) }}</span></td>
            <td class="tr-actions">
              <button type="button" class="tr-btn" (click)="ouvrirSuivi(l)">History</button>
              @if (l.statut === 'AFFECTEE' && affectationActive(l)) { <button type="button" class="tr-btn" [disabled]="enCours" (click)="retirer(l)">Unassign</button> }
              @if (l.statut === 'CREEE' || l.statut === 'AFFECTEE') { <button type="button" class="tr-btn tr-danger" [disabled]="enCours" (click)="annuler(l)">Cancel</button> }
              @if (l.statut === 'EN_COURS') { <button type="button" class="tr-btn" [disabled]="enCours" (click)="reinitialiser(l)">Reset code attempts</button> }
            </td>
          </tr>
        } @empty { <tr><td colspan="7" class="tr-empty">No delivery.</td></tr> }
      </tbody>
    </table></div>
  </section>
}

<!-- ===== Transporteurs ===== -->
@if (onglet === 'carriers') {
  <section class="tr-card tr-panel">
    <div class="tr-panel-head">
      <div><h2>Carriers</h2><p>Only a VALIDATED and available carrier can receive deliveries.</p></div>
      <select [(ngModel)]="filtreValidation" aria-label="Filter carriers"><option value="">All</option><option value="EN_ATTENTE">Pending</option><option value="VALIDE">Validated</option><option value="REFUSE">Refused</option></select>
    </div>
    <div class="tr-scroll"><table class="tr-table">
      <thead><tr><th>Company</th><th>Contact</th><th>Coverage</th><th class="tr-num">Vehicles</th><th>Available</th><th>Validation</th><th></th></tr></thead>
      <tbody>
        @for (t of transporteursFiltres; track t.id) {
          <tr>
            <td><strong>{{ t.nomEntreprise }}</strong><div class="tr-muted">{{ ((t.prenom || '') + ' ' + (t.nom || '')).trim() || nom(t.idUtilisateur) }}</div></td>
            <td>{{ t.email || '—' }}<div class="tr-muted">{{ t.telephone }}</div></td>
            <td class="tr-route">{{ t.zonesCouverture?.length ? t.zonesCouverture!.join(', ') : 'All zones' }}</td>
            <td class="tr-num">{{ vehiculesDu(t.id).length }}</td>
            <td>{{ t.disponible ? 'Yes' : 'No' }}</td>
            <td><span class="tr-badge" [class]="'tr-badge tr-' + t.statutValidation">{{ libelleValidation(t.statutValidation) }}</span></td>
            <td class="tr-actions">
              @if (t.statutValidation !== 'VALIDE') { <button type="button" class="tr-btn tr-primary" [disabled]="enCours" (click)="valider(t, 'VALIDE')">Validate</button> }
              @if (t.statutValidation !== 'REFUSE') { <button type="button" class="tr-btn tr-danger" [disabled]="enCours" (click)="valider(t, 'REFUSE')">Refuse</button> }
            </td>
          </tr>
        } @empty { <tr><td colspan="7" class="tr-empty">No carrier.</td></tr> }
      </tbody>
    </table></div>
  </section>
}

<!-- ===== Flotte ===== -->
@if (onglet === 'fleet') {
  <section class="tr-card tr-panel">
    <h2>Fleet</h2><p>All carriers' vehicles. A vehicle in maintenance is never assigned.</p>
    <div class="tr-scroll"><table class="tr-table">
      <thead><tr><th>Plate</th><th>Carrier</th><th class="tr-num">Capacity</th><th>Status</th><th></th></tr></thead>
      <tbody>
        @for (v of vehicules; track v.id) {
          <tr>
            <td><strong>{{ v.numeroImmatriculation }}</strong></td>
            <td>{{ entreprise(v.transporteurId) }}</td>
            <td class="tr-num">{{ v.capaciteKg | number: '1.0-0' }} kg</td>
            <td><span class="tr-badge" [class]="'tr-badge tr-' + v.statut">{{ libelleVehicule(v.statut) }}</span></td>
            <td class="tr-actions">
              @if (v.statut === 'DISPONIBLE') { <button type="button" class="tr-btn" [disabled]="enCours" (click)="statutVehicule(v, 'EN_MAINTENANCE')">Set in maintenance</button> }
              @if (v.statut === 'EN_MAINTENANCE') { <button type="button" class="tr-btn tr-primary" [disabled]="enCours" (click)="statutVehicule(v, 'DISPONIBLE')">Back in service</button> }
            </td>
          </tr>
        } @empty { <tr><td colspan="5" class="tr-empty">No vehicle.</td></tr> }
      </tbody>
    </table></div>
  </section>
}

<!-- ===== Fenêtre : affectation manuelle ===== -->
@if (aAffecterManuellement; as l) {
  <div class="tr-overlay" (click)="fermer()">
    <section class="tr-dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <header><h2>Assign delivery · {{ nom(l.idClient) }}</h2><button type="button" class="tr-close" (click)="fermer()" aria-label="Close">×</button></header>
      <p class="tr-muted">{{ l.quantiteKg | number: '1.0-1' }} kg · {{ l.datePrevue | date: 'dd/MM/yyyy' }} · to {{ l.itineraire?.destination }}</p>
      @if (chargementVehicules) { <p>Loading available vehicles…</p> }
      @else if (vehiculesLibres.length === 0) { <p class="tr-empty">No vehicle free on this date with enough capacity.</p> }
      @else {
        @for (v of vehiculesLibres; track v.id) {
          <label class="tr-choice" [class.tr-choice-off]="!transporteurUtilisable(v.transporteurId)">
            <input type="radio" name="vehicule" [value]="v.id" [(ngModel)]="vehiculeChoisi" [disabled]="!transporteurUtilisable(v.transporteurId)">
            <span><strong>{{ v.numeroImmatriculation }}</strong> · {{ v.capaciteKg | number: '1.0-0' }} kg</span>
            <span class="tr-muted">{{ entreprise(v.transporteurId) }}{{ transporteurUtilisable(v.transporteurId) ? '' : ' · carrier not validated or unavailable' }}</span>
          </label>
        }
      }
      @if (erreurDialogue) { <p class="tr-error-text">{{ erreurDialogue }}</p> }
      <footer>
        <button type="button" class="tr-btn" (click)="fermer()">Cancel</button>
        <button type="button" class="tr-btn tr-primary" [disabled]="!vehiculeChoisi || enCours" (click)="affecterManu(l)">Assign</button>
      </footer>
    </section>
  </div>
}

<!-- ===== Fenêtre : historique ===== -->
@if (suivi; as s) {
  <div class="tr-overlay" (click)="suivi = null">
    <section class="tr-dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
      <header><h2>Delivery history</h2><button type="button" class="tr-close" (click)="suivi = null" aria-label="Close">×</button></header>
      <p><span class="tr-badge" [class]="'tr-badge tr-' + s.statutActuel">{{ libelleLivraison(s.statutActuel) }}</span></p>
      <ol class="tr-timeline">
        @for (e of s.evenements; track e.id) {
          <li [class.tr-incident]="estIncident(e.type)"><strong>{{ e.type }}</strong>{{ e.nouveauStatut ? ' · ' + libelleLivraison(e.nouveauStatut) : '' }}
            <div class="tr-muted">{{ e.dateHeureEvenement | date: 'dd/MM/yy HH:mm' }}{{ e.commentaire ? ' — ' + e.commentaire : '' }}</div></li>
        }
      </ol>
    </section>
  </div>
}
`,
    styles: [`
:host { display: block; }
.tr-heading { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; margin-bottom: 18px; }
.tr-heading h1 { font-size: 30px; }
.tr-heading p, .tr-panel p { margin: 4px 0 12px; color: var(--ag-muted, #756d5f); font-size: 12.5px; }
.tr-card { background: var(--ag-paper, #fffbf2); border: 1px solid var(--ag-line, #e3dbcb); border-radius: 13px; }
.tr-kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; margin-bottom: 16px; }
.tr-kpis .tr-card { padding: 15px 16px; display: flex; flex-direction: column; gap: 4px; text-align: left; font: inherit; cursor: pointer; }
.tr-kpis small { color: var(--ag-muted, #756d5f); font-size: 12px; font-weight: 600; }
.tr-kpis strong { font-family: var(--font-display, Georgia, serif); font-size: 28px; color: var(--ag-forest, #1f4a33); }
.tr-kpis span { color: var(--ag-muted, #756d5f); font-size: 11.5px; }
.tr-card-alert { border-color: #e7c98a !important; background: #fdf6e3 !important; }
.tr-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
.tr-tabs button { border: 1px solid var(--ag-line, #e3dbcb); background: #fffdf6; border-radius: 999px; padding: 7px 14px; font: inherit; font-size: 13px; cursor: pointer; color: var(--ag-muted, #756d5f); }
.tr-tabs .tr-current { background: var(--ag-forest, #1f4a33); color: #fff; border-color: var(--ag-forest, #1f4a33); }
.tr-panel { padding: 18px 20px; margin-bottom: 18px; }
.tr-panel h2 { font-size: 20px; }
.tr-panel-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 8px; }
.tr-panel-head select { border: 1px solid var(--ag-line, #e3dbcb); border-radius: 8px; padding: 6px 10px; background: #fff; font: inherit; font-size: 13px; }
.tr-scroll { overflow-x: auto; }
.tr-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.tr-table th { text-align: left; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--ag-muted, #756d5f); padding: 8px 10px; border-bottom: 1.5px solid var(--ag-line, #e3dbcb); white-space: nowrap; }
.tr-table td { padding: 10px; border-bottom: 1px dashed var(--ag-line, #e3dbcb); vertical-align: middle; }
.tr-num { text-align: right; white-space: nowrap; }
.tr-nowrap { white-space: nowrap; }
.tr-route { max-width: 260px; }
.tr-actions { display: flex; gap: 6px; justify-content: flex-end; flex-wrap: wrap; }
.tr-empty { text-align: center; color: var(--ag-muted, #756d5f); padding: 22px !important; }
.tr-muted { color: var(--ag-muted, #756d5f); font-size: 11.5px; }
.tr-btn { border: 1px solid var(--ag-forest, #1f4a33); background: transparent; color: var(--ag-forest, #1f4a33); border-radius: 999px; padding: 5px 12px; font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.tr-btn:disabled { opacity: .5; cursor: default; }
.tr-primary { background: var(--ag-forest, #1f4a33); color: #fff; }
.tr-danger { border-color: #a3412b; color: #a3412b; }
.tr-badge { display: inline-block; border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 700; background: #ece8dc; color: #5b5547; white-space: nowrap; }
.tr-CREEE, .tr-EN_ATTENTE { background: #f4ead0 !important; color: #7a5b12; }
.tr-AFFECTEE, .tr-AFFECTE { background: #e2ecf3 !important; color: #2f5873; }
.tr-EN_COURS { background: #e8e4f3 !important; color: #4b3f7a; }
.tr-LIVREE, .tr-VALIDE, .tr-DISPONIBLE { background: #e1efdc !important; color: #2f6b33; }
.tr-ECHOUEE, .tr-ANNULEE, .tr-REFUSE, .tr-EN_MAINTENANCE { background: #fbe1d9 !important; color: #9a3a25; }
.tr-alert { display: flex; justify-content: space-between; gap: 1rem; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-size: 13px; }
.tr-alert button { border: 0; background: transparent; cursor: pointer; font-size: 16px; color: inherit; }
.tr-error { background: #fbe9e4; color: #8a3b2a; }
.tr-ok { background: #e6f1e1; color: #2f6b33; }
.tr-error-text { color: #8a3b2a; font-size: 13px; }
.tr-overlay { position: fixed; inset: 0; background: #1b2a1f66; display: flex; align-items: center; justify-content: center; z-index: 50; padding: 16px; }
.tr-dialog { background: #fffbf2; border-radius: 14px; width: min(560px, 100%); max-height: 85vh; overflow: auto; padding: 20px 22px; }
.tr-dialog header, .tr-dialog footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.tr-dialog footer { justify-content: flex-end; margin-top: 14px; }
.tr-close { border: 0; background: transparent; font-size: 22px; cursor: pointer; }
.tr-choice { display: grid; grid-template-columns: auto 1fr; gap: 2px 10px; align-items: center; padding: 9px 10px; border: 1px solid var(--ag-line, #e3dbcb); border-radius: 10px; margin-top: 8px; cursor: pointer; }
.tr-choice .tr-muted { grid-column: 2; }
.tr-choice-off { opacity: .55; cursor: not-allowed; }
.tr-timeline { list-style: none; padding: 0; margin: 10px 0 0; border-left: 2px solid var(--ag-line, #e3dbcb); }
.tr-timeline li { padding: 6px 0 10px 14px; font-size: 13px; }
.tr-incident strong { color: #a3412b; }
`],
})
export class AdminTransportComponent implements OnInit {
    private readonly api = inject(AdminTransportService);
    private readonly auth = inject(AdminApiService);

    readonly statutsLivraison: StatutLivraison[] = ['CREEE', 'AFFECTEE', 'EN_COURS', 'LIVREE', 'ECHOUEE', 'ANNULEE'];

    livraisons: Livraison[] = [];
    transporteurs: Transporteur[] = [];
    vehicules: Vehicule[] = [];
    affectations: Affectation[] = [];
    private users = new Map<number, AuthUser>();

    onglet: Onglet = 'assign';
    filtreStatut: StatutLivraison | '' = '';
    filtreValidation: StatutValidation | '' = '';
    chargement = false;
    enCours = false;
    erreur = '';
    notice = '';

    // fenêtres
    aAffecterManuellement: Livraison | null = null;
    vehiculesLibres: Vehicule[] = [];
    vehiculeChoisi = '';
    chargementVehicules = false;
    erreurDialogue = '';
    suivi: Suivi | null = null;

    ngOnInit(): void {
        this.charger();
    }

    charger(): void {
        this.chargement = true;
        forkJoin({
            livraisons: this.api.livraisons(),
            transporteurs: this.api.transporteurs(),
            vehicules: this.api.vehicules(),
            affectations: this.api.affectations(),
        }).subscribe({
            next: (d) => {
                this.livraisons = [...d.livraisons].sort((a, b) => (b.datePrevue ?? '').localeCompare(a.datePrevue ?? ''));
                this.transporteurs = d.transporteurs;
                this.vehicules = d.vehicules;
                this.affectations = d.affectations;
                this.chargement = false;
            },
            error: (err: HttpErrorResponse) => {
                this.chargement = false;
                this.erreur = err.status === 0 || err.status === 503
                    ? 'Transport service unavailable (check that it is UP in Eureka).'
                    : err.status === 401 || err.status === 403 ? 'Transport refused the admin token (ADMIN role expected).' : messageErreur(err);
            },
        });
        this.auth.users().subscribe({ next: (u) => this.users = new Map(u.map(x => [x.id, x])), error: () => {} });
    }

    // ---------- indicateurs ----------
    get aAffecter(): Livraison[] { return this.livraisons.filter(l => l.statut === 'CREEE'); }
    get enAttente(): Transporteur[] { return this.transporteurs.filter(t => t.statutValidation === 'EN_ATTENTE'); }
    get transporteursValides(): number { return this.transporteurs.filter(t => t.statutValidation === 'VALIDE').length; }
    get tauxLivraison(): number {
        const total = this.livraisons.filter(l => l.statut !== 'ANNULEE').length;
        return total ? 100 * this.compte('LIVREE') / total : 0;
    }
    get livraisonsFiltrees(): Livraison[] { return this.livraisons.filter(l => !this.filtreStatut || l.statut === this.filtreStatut); }
    get transporteursFiltres(): Transporteur[] {
        return this.transporteurs.filter(t => !this.filtreValidation || t.statutValidation === this.filtreValidation)
            .sort((a, b) => Number(b.statutValidation === 'EN_ATTENTE') - Number(a.statutValidation === 'EN_ATTENTE'));
    }
    compte(s: StatutLivraison): number { return this.livraisons.filter(l => l.statut === s).length; }
    compteVehicules(s: StatutVehicule): number { return this.vehicules.filter(v => v.statut === s).length; }

    // ---------- liens entre les données ----------
    affectationActive(l: Livraison): Affectation | undefined { return this.affectations.find(a => a.idLivraison === l.id && a.actif); }
    vehiculeDe(l: Livraison): Vehicule | undefined {
        const a = this.affectationActive(l) ?? this.affectations.filter(x => x.idLivraison === l.id).at(-1);
        return a ? this.vehicules.find(v => v.id === a.idVehicule) : undefined;
    }
    vehiculesDu(idTransporteur: string): Vehicule[] { return this.vehicules.filter(v => v.transporteurId === idTransporteur); }
    entreprise(idTransporteur: string): string { return this.transporteurs.find(t => t.id === idTransporteur)?.nomEntreprise ?? '—'; }
    transporteurUtilisable(idTransporteur: string): boolean {
        const t = this.transporteurs.find(x => x.id === idTransporteur);
        return !!t && t.statutValidation === 'VALIDE' && t.disponible;
    }
    nom(idAuth: number | null): string {
        if (idAuth == null) return '—';
        const u = this.users.get(idAuth);
        return u ? (`${u.prenom} ${u.nom}`.trim() || u.email) : 'Unknown user';
    }

    // ---------- actions ----------
    valider(t: Transporteur, statut: StatutValidation): void {
        this.executer(this.api.valider(t.id, statut),
            statut === 'VALIDE' ? `${t.nomEntreprise} validated: it can now receive deliveries.` : `${t.nomEntreprise} refused.`);
    }

    affecterAuto(l: Livraison): void {
        this.executer(this.api.affecterAutomatiquement(l.id), `Order #${l.idCommande} assigned automatically.`);
    }

    ouvrirAffectation(l: Livraison): void {
        this.aAffecterManuellement = l;
        this.vehiculeChoisi = '';
        this.erreurDialogue = '';
        this.vehiculesLibres = [];
        this.chargementVehicules = true;
        this.api.vehiculesDisponibles(l.datePrevue, l.quantiteKg).subscribe({
            next: (v) => { this.vehiculesLibres = v; this.chargementVehicules = false; },
            error: (err) => { this.erreurDialogue = messageErreur(err); this.chargementVehicules = false; },
        });
    }

    affecterManu(l: Livraison): void {
        this.enCours = true;
        this.api.affecterManuellement(l.id, this.vehiculeChoisi).subscribe({
            next: () => { this.enCours = false; this.fermer(); this.succes(`Order #${l.idCommande} assigned.`); },
            error: (err) => { this.enCours = false; this.erreurDialogue = messageErreur(err); },
        });
    }

    retirer(l: Livraison): void {
        const a = this.affectationActive(l);
        if (!a) return;
        this.executer(this.api.retirerAffectation(a.id), `Assignment of order #${l.idCommande} removed: back to “To assign”.`);
    }

    annuler(l: Livraison): void {
        if (!confirm(`Cancel the delivery of order #${l.idCommande}?`)) return;
        this.executer(this.api.annuler(l.id, 'Annulée par l\u2019administrateur'), `Delivery of order #${l.idCommande} cancelled.`);
    }

    reinitialiser(l: Livraison): void {
        this.executer(this.api.reinitialiserTentatives(l.id), `Code attempts reset for order #${l.idCommande}.`);
    }

    statutVehicule(v: Vehicule, statut: StatutVehicule): void {
        this.executer(this.api.changerStatutVehicule(v, statut),
            statut === 'EN_MAINTENANCE' ? `${v.numeroImmatriculation} set in maintenance.` : `${v.numeroImmatriculation} back in service.`);
    }

    ouvrirSuivi(l: Livraison): void {
        this.api.suivi(l.id).subscribe({ next: (s) => this.suivi = s, error: (err) => this.erreur = messageErreur(err) });
    }

    fermer(): void { this.aAffecterManuellement = null; }

    estIncident(type: string): boolean { return ['RETARD', 'PRODUIT_ENDOMMAGE', 'ECHEC_LIVRAISON'].includes(type); }

    libelleLivraison(s: StatutLivraison): string {
        return { CREEE: 'Created', AFFECTEE: 'Assigned', EN_COURS: 'In transit', LIVREE: 'Delivered', ECHOUEE: 'Failed', ANNULEE: 'Cancelled' }[s];
    }
    libelleValidation(s: StatutValidation): string { return { EN_ATTENTE: 'Pending', VALIDE: 'Validated', REFUSE: 'Refused' }[s]; }
    libelleVehicule(s: StatutVehicule): string { return { DISPONIBLE: 'Available', AFFECTE: 'Assigned', EN_MAINTENANCE: 'Maintenance' }[s]; }

    private executer(appel: Observable<unknown>, message: string): void {
        this.enCours = true;
        this.erreur = '';
        appel.subscribe({
            next: () => { this.enCours = false; this.succes(message); },
            error: (err: HttpErrorResponse) => { this.enCours = false; this.notice = ''; this.erreur = messageErreur(err); },
        });
    }

    private succes(message: string): void {
        this.notice = message;
        this.charger();
    }
}

/** Message renvoyé par Transport (ProblemDetail ou { message }). */
function messageErreur(err: HttpErrorResponse): string {
    const e = err.error;
    if (typeof e === 'string' && e.trim()) return e;
    return e?.detail || e?.message || e?.error || `Error ${err.status}`;
}