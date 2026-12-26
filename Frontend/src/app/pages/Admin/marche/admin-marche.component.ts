import { DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AdminApiService, AuthUser } from '../admin-api.service';
import { AdminMarcheService, CommandeMarche, LivraisonResume, LotResume } from './admin-marche.service';

type Statut = CommandeMarche['statut'];

/** Section « Farm shop » de l'espace admin : commandes du Marché lues par ses routes ouvertes, sans modifier le microservice. */
@Component({
    selector: 'ag-admin-marche',
    standalone: true,
    imports: [FormsModule, DecimalPipe],
    template: `
<section class="mk-heading">
    <div><h1>Crop health</h1></div>
  <button type="button" class="mk-btn" (click)="charger()" [disabled]="chargement">{{ chargement ? 'Loading… ' + commandes.length : '↻ Refresh' }}</button>
</section>

@if (marcheIndisponible) { <div class="mk-alert">Marché service unavailable{{ commandes.length ? ': list may be incomplete' : '' }}. Check that FarmShopService is UP in Eureka.</div> }

<div class="mk-kpis">
  <article class="mk-card"><small>Orders</small><strong>{{ commandes.length }}</strong><span>{{ compte('EN_ATTENTE') }} waiting for the farmer</span></article>
  <article class="mk-card"><small>Paid orders</small><strong>{{ payees.length }}</strong><span>{{ (commandes.length ? 100 * payees.length / commandes.length : 0) | number: '1.0-0' }}% of orders</span></article>
  <article class="mk-card"><small>Revenue (paid)</small><strong>{{ chiffreAffaires | number: '1.0-3' }} <em>DT</em></strong><span>average {{ (payees.length ? chiffreAffaires / payees.length : 0) | number: '1.0-3' }} DT</span></article>
  <article class="mk-card"><small>Quantity sold</small><strong>{{ kgVendus | number: '1.0-1' }} <em>kg</em></strong><span>paid orders only</span></article>
  <article class="mk-card"><small>Refused / cancelled</small><strong>{{ compte('REFUSEE') + compte('ANNULEE') }}</strong><span>{{ compte('REFUSEE') }} refused · {{ compte('ANNULEE') }} cancelled</span></article>
</div>

<div class="mk-grid">
  <section class="mk-card mk-panel">
    <h2>Orders by status</h2>
    @for (s of statuts; track s) {
      <button type="button" class="mk-bar-row" [class.mk-selected]="filtreStatut === s" (click)="filtreStatut = filtreStatut === s ? '' : s">
        <span>{{ libelle(s) }}</span>
        <span class="mk-bar"><i [style.width.%]="commandes.length ? 100 * compte(s) / commandes.length : 0" [class]="'mk-' + s"></i></span>
        <strong>{{ compte(s) }}</strong>
      </button>
    }
  </section>
  <section class="mk-card mk-panel">
    <h2>Top farmers</h2><p>By revenue of paid orders</p>
    @for (v of topVendeurs; track v.id) {
      <div class="mk-top-row"><span>{{ nom(v.id) }}</span><small>{{ v.commandes }} order(s)</small><strong>{{ v.montant | number: '1.0-3' }} DT</strong></div>
    } @empty { <p class="mk-empty">No paid order yet.</p> }
  </section>
</div>

<section class="mk-card mk-panel">
  <div class="mk-panel-head">
    <div><h2>All orders</h2><p>{{ filtrees.length }} order(s){{ filtreStatut ? ' · ' + libelle(filtreStatut) : '' }}</p></div>
    <div class="mk-filters">
      <input type="search" placeholder="Search client, farmer, product, address…" [(ngModel)]="recherche" aria-label="Search orders">
      <select [(ngModel)]="filtreStatut" aria-label="Filter by status"><option value="">All statuses</option>@for (s of statuts; track s) { <option [value]="s">{{ libelle(s) }}</option> }</select>
    </div>
  </div>
  <div class="mk-scroll">
    <table class="mk-table">
      <thead><tr><th>Order</th><th>Client</th><th>Farmer</th><th>Product / lot</th><th class="mk-num">Quantity</th><th class="mk-num">Amount</th><th>Delivery address</th><th>Status</th><th>Delivery</th></tr></thead>
      <tbody>
        @for (c of filtrees; track c.idCommande) {
          <tr>
            <td><strong>#{{ c.idCommande }}</strong></td>
            <td>{{ nom(c.idClient) }}</td>
            <td>{{ nom(c.idVendeur) }}</td>
            <td>{{ produit(c.idLot) }}</td>
            <td class="mk-num">{{ c.quantiteKg | number: '1.0-1' }} kg</td>
            <td class="mk-num">{{ c.montantTotal != null ? (c.montantTotal | number: '1.3-3') + ' DT' : '—' }}</td>
            <td class="mk-addr">{{ adresse(c.adresseLivraison) }}</td>
            <td><span class="mk-badge" [class]="'mk-badge mk-' + c.statut">{{ libelle(c.statut) }}</span></td>
            <td>{{ livraison(c.idCommande) }}</td>
          </tr>
        } @empty { <tr><td colspan="9" class="mk-empty">{{ chargement ? 'Reading orders from the Marché…' : 'No order.' }}</td></tr> }
      </tbody>
    </table>
  </div>
</section>
<p class="mk-note">The Marché exposes no admin API: this section only reads its public internal route (no change to the microservice). Names come from the Auth service, products from Exploitation, delivery status from Transport.</p>
`,
    styles: [`
:host { display: block; }
.mk-heading { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; margin-bottom: 18px; }
.mk-heading h1 { font-size: 30px; }
.mk-heading p, .mk-panel p { margin: 4px 0 0; color: var(--ag-muted, #756d5f); font-size: 12.5px; }
.mk-heading code { font-size: 11.5px; background: #efe9da; padding: 1px 5px; border-radius: 5px; }
.mk-card { background: var(--ag-paper, #fffbf2); border: 1px solid var(--ag-line, #e3dbcb); border-radius: 13px; }
.mk-kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; margin-bottom: 18px; }
.mk-kpis .mk-card { padding: 15px 16px; display: flex; flex-direction: column; gap: 4px; }
.mk-kpis small { color: var(--ag-muted, #756d5f); font-size: 12px; font-weight: 600; }
.mk-kpis strong { font-family: var(--font-display, Georgia, serif); font-size: 28px; color: var(--ag-forest, #1f4a33); }
.mk-kpis strong em { font-size: 14px; font-style: normal; color: var(--ag-muted, #756d5f); }
.mk-kpis span { color: var(--ag-muted, #756d5f); font-size: 11.5px; }
.mk-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; margin-bottom: 18px; }
@media (max-width: 900px) { .mk-grid { grid-template-columns: 1fr; } }
.mk-panel { padding: 18px 20px; margin-bottom: 18px; }
.mk-grid .mk-panel { margin-bottom: 0; }
.mk-panel h2 { font-size: 20px; margin-bottom: 8px; }
.mk-bar-row { display: grid; grid-template-columns: 120px 1fr 34px; align-items: center; gap: 10px; width: 100%; border: 0; background: transparent; padding: 6px 4px; border-radius: 8px; font: inherit; font-size: 13px; cursor: pointer; text-align: left; }
.mk-bar-row:hover, .mk-selected { background: #f3eedf; }
.mk-bar-row strong { text-align: right; }
.mk-bar { height: 9px; background: #ece6d6; border-radius: 99px; overflow: hidden; }
.mk-bar i { display: block; height: 100%; border-radius: 99px; background: #9aa48e; }
.mk-top-row { display: grid; grid-template-columns: 1fr auto auto; gap: 12px; align-items: center; padding: 9px 0; border-bottom: 1px dashed var(--ag-line, #e3dbcb); font-size: 13px; }
.mk-top-row small { color: var(--ag-muted, #756d5f); }
.mk-panel-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 12px; flex-wrap: wrap; }
.mk-filters { display: flex; gap: 8px; flex-wrap: wrap; }
.mk-filters input, .mk-filters select { border: 1px solid var(--ag-line, #e3dbcb); border-radius: 8px; padding: 6px 10px; background: #fff; font: inherit; font-size: 13px; }
.mk-filters input { min-width: 240px; }
.mk-scroll { overflow-x: auto; }
.mk-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.mk-table th { text-align: left; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--ag-muted, #756d5f); padding: 8px 10px; border-bottom: 1.5px solid var(--ag-line, #e3dbcb); white-space: nowrap; }
.mk-table td { padding: 10px; border-bottom: 1px dashed var(--ag-line, #e3dbcb); vertical-align: middle; }
.mk-num { text-align: right; white-space: nowrap; }
.mk-addr { max-width: 240px; }
.mk-empty { text-align: center; color: var(--ag-muted, #756d5f); padding: 22px !important; }
.mk-btn { border: 1px solid var(--ag-forest, #1f4a33); background: transparent; color: var(--ag-forest, #1f4a33); border-radius: 999px; padding: 5px 12px; font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.mk-btn:disabled { opacity: .6; cursor: default; }
.mk-alert { border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-size: 13px; background: #fbe9e4; color: #8a3b2a; }
.mk-note { color: var(--ag-muted, #756d5f); font-size: 11.5px; }
.mk-badge { display: inline-block; border-radius: 999px; padding: 3px 9px; font-size: 11px; font-weight: 700; background: #ece8dc; color: #5b5547; white-space: nowrap; }
.mk-EN_ATTENTE { background: #f4ead0 !important; color: #7a5b12; }
.mk-ACCEPTEE, .mk-CONFIRMEE { background: #e2ecf3 !important; color: #2f5873; }
.mk-EN_PREPARATION, .mk-EN_LIVRAISON { background: #e8e4f3 !important; color: #4b3f7a; }
.mk-LIVREE { background: #e1efdc !important; color: #2f6b33; }
.mk-REFUSEE, .mk-ANNULEE { background: #fbe1d9 !important; color: #9a3a25; }
`],
})
export class AdminMarcheComponent implements OnInit {
    private readonly api = inject(AdminMarcheService);
    private readonly auth = inject(AdminApiService);
    private readonly cdr = inject(ChangeDetectorRef);

    readonly statuts: Statut[] = ['EN_ATTENTE', 'ACCEPTEE', 'CONFIRMEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE', 'REFUSEE', 'ANNULEE'];
    /** Statuts d'une commande payée (le paiement la fait passer à CONFIRMEE). */
    private readonly payes: Statut[] = ['CONFIRMEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE'];

    commandes: CommandeMarche[] = [];
    private users = new Map<number, AuthUser>();
    private lots = new Map<number, LotResume>();
    private livraisons = new Map<number, LivraisonResume>();
    chargement = false;
    marcheIndisponible = false;
    filtreStatut: Statut | '' = '';
    recherche = '';

    ngOnInit(): void {
        this.charger();
    }

    async charger(): Promise<void> {
        if (this.chargement) return;
        this.chargement = true;
        this.marcheIndisponible = false;
        // Noms (Auth), lots (Exploitation) et livraisons (Transport) en parallèle de la lecture des commandes
        forkJoin({ users: this.auth.users(), lots: this.api.lots(), livraisons: this.api.livraisons() }).subscribe({
            next: ({ users, lots, livraisons }) => {
                this.users = new Map(users.map(u => [u.id, u]));
                this.lots = new Map((lots ?? []).map(l => [l.id, l]));
                this.livraisons = new Map((livraisons ?? []).map(l => [l.idCommande, l]));
            },
            error: () => { /* les noms restent des ids */ },
        });
        const lecture = await this.api.toutesLesCommandes();
        this.commandes = lecture.commandes;
        this.marcheIndisponible = lecture.marcheIndisponible;
        this.chargement = false;
        this.cdr.detectChanges();   // fin d'un traitement async/await : on rafraîchit l'affichage
    }

    get payees(): CommandeMarche[] { return this.commandes.filter(c => this.payes.includes(c.statut)); }
    get chiffreAffaires(): number { return this.payees.reduce((s, c) => s + (Number(c.montantTotal) || 0), 0); }
    get kgVendus(): number { return this.payees.reduce((s, c) => s + (c.quantiteKg || 0), 0); }
    compte(statut: Statut): number { return this.commandes.filter(c => c.statut === statut).length; }

    get topVendeurs(): { id: number; commandes: number; montant: number }[] {
        const parVendeur = new Map<number, { id: number; commandes: number; montant: number }>();
        for (const c of this.payees) {
            if (c.idVendeur == null) continue;
            const v = parVendeur.get(c.idVendeur) ?? { id: c.idVendeur, commandes: 0, montant: 0 };
            v.commandes++;
            v.montant += Number(c.montantTotal) || 0;
            parVendeur.set(c.idVendeur, v);
        }
        return [...parVendeur.values()].sort((a, b) => b.montant - a.montant).slice(0, 5);
    }

    get filtrees(): CommandeMarche[] {
        const terme = this.recherche.trim().toLowerCase();
        return this.commandes.filter(c =>
            (!this.filtreStatut || c.statut === this.filtreStatut) &&
            (!terme || ['#' + c.idCommande, this.nom(c.idClient), this.nom(c.idVendeur), this.produit(c.idLot), c.adresseLivraison ?? '']
                .join(' ').toLowerCase().includes(terme)));
    }

    /** Nom depuis le service Auth (les ids du Marché sont des authUserId). */
    nom(id: number | null): string {
        if (id == null) return '—';
        const u = this.users.get(id);
        return u ? `${u.prenom} ${u.nom}`.trim() || u.email : `User #${id}`;
    }

    produit(idLot: number | null): string {
        if (idLot == null) return '—';
        const lot = this.lots.get(idLot);
        return lot ? `${lot.produit} · ${lot.codeLot}` : `Lot #${idLot}`;
    }

    livraison(idCommande: number): string {
        const l = this.livraisons.get(idCommande);
        return l ? this.libelleLivraison(l.statut) : '—';
    }

    /** « DELIVER - rue … » → « rue … » ; « COLLECT » → retrait sur place. */
    adresse(a: string | null): string {
        if (!a) return '—';
        if (/^collect/i.test(a.trim())) return 'Pick-up at the farm';
        return a.replace(/^deliver\s*-\s*/i, '');
    }

    libelle(s: Statut): string {
        return {
            EN_ATTENTE: 'Waiting', ACCEPTEE: 'Accepted', REFUSEE: 'Refused', CONFIRMEE: 'Paid',
            EN_PREPARATION: 'Preparing', EN_LIVRAISON: 'Shipping', LIVREE: 'Delivered', ANNULEE: 'Cancelled',
        }[s] ?? s;
    }

    private libelleLivraison(s: string): string {
        return ({ CREEE: 'Created', AFFECTEE: 'Vehicle assigned', EN_COURS: 'In transit', LIVREE: 'Delivered', ECHOUEE: 'Failed', ANNULEE: 'Cancelled' } as Record<string, string>)[s] ?? s;
    }
}