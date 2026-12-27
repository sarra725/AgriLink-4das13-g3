import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';
import { AdminMarcheService, CommandeMarche, LivraisonResume } from './admin-marche.service';

type Statut = CommandeMarche['statut'];

/** Section « Farm shop » de l'espace admin : lecture réservée au rôle ADMIN. */
@Component({
    selector: 'ag-admin-marche',
    standalone: true,
    imports: [FormsModule, DecimalPipe, DatePipe],
    template: `
<section class="mk-heading">
    <div><h1>Farm shop</h1></div>
  <button type="button" class="mk-btn" (click)="charger()" [disabled]="chargement">{{ chargement ? 'Loading…' : '↻ Refresh' }}</button>
</section>

@if (chargement) { <p class="mk-note" role="status">Loading orders…</p> }
@else if (erreur) { <div class="mk-alert" role="alert">{{ erreur }}</div> }
@else {
@if (transportIndisponible) { <div class="mk-alert">Delivery status unavailable. Order data is loaded.</div> }

<div class="mk-kpis">
  <article class="mk-card"><small>Orders</small><strong>{{ commandes.length }}</strong><span>{{ compte('EN_ATTENTE') }} waiting for the farmer</span></article>
  <article class="mk-card"><small>Paid orders</small><strong>{{ payees.length }}</strong><span>{{ (commandes.length ? 100 * payees.length / commandes.length : 0) | number: '1.0-0' }}% of orders</span></article>
  <article class="mk-card"><small>Revenue (paid)</small><strong>{{ chiffreAffaires | number: '1.0-3' }} <em>DT</em></strong><span>average {{ (payees.length ? chiffreAffaires / payees.length : 0) | number: '1.0-3' }} DT</span></article>
  <article class="mk-card"><small>Quantity sold</small><strong>{{ kgVendus | number: '1.0-1' }} <em>kg</em></strong><span>successful payments · kg units only</span></article>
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
    <h2>Top farmers</h2><p>By successful payment amount</p>
    @for (v of topVendeurs; track v.id) {
      <div class="mk-top-row"><span>{{ v.nom }}</span><small>{{ v.commandes }} order(s)</small><strong>{{ v.montant | number: '1.0-3' }} DT</strong></div>
    } @empty { <p class="mk-empty">No paid order yet.</p> }
  </section>
</div>

<section class="mk-card mk-panel">
  <div class="mk-panel-head">
    <div><h2>All orders</h2><p>{{ filtrees.length }} order(s){{ filtreStatut ? ' · ' + libelle(filtreStatut) : '' }}</p></div>
    <div class="mk-filters">
      <input type="search" placeholder="Search order, client, farmer, product…" [(ngModel)]="recherche" aria-label="Search orders">
      <select [(ngModel)]="filtreStatut" aria-label="Filter by status"><option value="">All statuses</option>@for (s of statuts; track s) { <option [value]="s">{{ libelle(s) }}</option> }</select>
    </div>
  </div>
  <div class="mk-scroll">
    <table class="mk-table">
      <thead><tr><th>Order</th><th>Date</th><th>Client</th><th>Farmer</th><th>Products</th><th class="mk-num">Quantity</th><th class="mk-num">Amount</th><th>Delivery address</th><th>Status</th><th>Delivery</th></tr></thead>
      <tbody>
        @for (c of filtrees; track c.id) {
          <tr>
            <td>Order {{ c.id }}</td>
            <td>{{ c.dateCommande | date:'dd MMM yyyy, HH:mm' }}</td>
            <td>{{ client(c) }}</td>
            <td>{{ vendeur(c) }}</td>
            <td>{{ produits(c) }}</td>
            <td class="mk-num">{{ quantites(c) }}</td>
            <td class="mk-num">{{ c.montantTotal != null ? (c.montantTotal | number: '1.3-3') + ' DT' : '—' }}</td>
            <td class="mk-addr">{{ adresse(c.adresseLivraison) }}</td>
            <td><span class="mk-badge" [class]="'mk-badge mk-' + c.statut">{{ libelle(c.statut) }}</span></td>
            <td>{{ livraison(c.id) }}</td>
          </tr>
        } @empty { <tr><td colspan="10" class="mk-empty">{{ commandes.length ? 'No matching order.' : 'No order yet.' }}</td></tr> }
      </tbody>
    </table>
  </div>
</section>
}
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
    private readonly destroyRef = inject(DestroyRef);
    private readonly cdr = inject(ChangeDetectorRef);

    readonly statuts: Statut[] = ['EN_ATTENTE', 'ACCEPTEE', 'CONFIRMEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE', 'REFUSEE', 'ANNULEE'];
    commandes: CommandeMarche[] = [];
    private paiements = new Map<number, number>();
    private livraisons = new Map<number, LivraisonResume[]>();
    chargement = true;
    erreur = '';
    transportIndisponible = false;
    filtreStatut: Statut | '' = '';
    recherche = '';

    ngOnInit(): void { this.chargement = false; this.charger(); }

    charger(): void {
        if (this.chargement) return;
        this.chargement = true;
        this.erreur = '';
        this.transportIndisponible = false;
        forkJoin({
            orders: this.api.toutesLesCommandes(),
            deliveries: this.api.livraisons().pipe(catchError(() => of(null))),
        }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: ({ orders, deliveries }) => {
                this.commandes = orders.map(o => o.commande);
                this.paiements = new Map(orders.filter(o => o.montantPaye != null)
                    .map(o => [o.commande.id, Number(o.montantPaye)]));
                this.livraisons = new Map();
                for (const d of deliveries ?? []) {
                    const liste = this.livraisons.get(d.idCommande) ?? [];
                    liste.push(d);
                    this.livraisons.set(d.idCommande, liste);
                }
                this.transportIndisponible = deliveries === null;
                this.chargement = false;
                this.cdr.markForCheck();
            },
            error: (err: unknown) => {
                const status = err instanceof HttpErrorResponse ? err.status : -1;
                this.erreur = status === 403 ? 'Access denied: ADMIN role required.'
                    : status === 401 ? 'Session expired. Please sign in again.'
                    : status === 404 ? 'Admin orders API not found. Deploy the FarmShop backend patch.'
                    : status > 0 ? `Unable to load orders (HTTP ${status}). Check FarmShop and AuthService.`
                    : 'Unable to reach the orders API. Check the Gateway and FarmShopService.';
                this.chargement = false;
                this.cdr.markForCheck();
            }
        });
    }

    get payees(): CommandeMarche[] { return this.commandes.filter(c => this.paiements.has(c.id)); }
    get chiffreAffaires(): number { return this.payees.reduce((sum, c) => sum + (this.paiements.get(c.id) ?? 0), 0); }
    get kgVendus(): number {
        return this.payees.reduce((sum, c) => sum + (c.lignesCommandes ?? [])
            .filter(l => l.unite?.trim().toLowerCase() === 'kg')
            .reduce((q, l) => q + Number(l.qte), 0), 0);
    }
    compte(statut: Statut): number { return this.commandes.filter(c => c.statut === statut).length; }

    get topVendeurs(): { id: number; nom: string; commandes: number; montant: number }[] {
        const parVendeur = new Map<number, { id: number; nom: string; commandes: number; montant: number }>();
        for (const c of this.payees) {
            const id = c.agriculteurId;
            const v = parVendeur.get(id) ?? { id, nom: this.vendeur(c), commandes: 0, montant: 0 };
            v.commandes++;
            v.montant += this.paiements.get(c.id) ?? 0;
            parVendeur.set(id, v);
        }
        return [...parVendeur.values()].sort((a, b) => b.montant - a.montant).slice(0, 5);
    }

    get filtrees(): CommandeMarche[] {
        const terme = this.recherche.trim().toLowerCase();
        return this.commandes.filter(c =>
            (!this.filtreStatut || c.statut === this.filtreStatut) &&
            (!terme || [c.id, this.client(c), this.vendeur(c), this.produits(c), c.adresseLivraison ?? '']
                .join(' ').toLowerCase().includes(terme)));
    }

    client(c: CommandeMarche): string {
        return [c.prenomClient, c.nomClient].filter(Boolean).join(' ') || 'Client ' + c.clientId;
    }
    vendeur(c: CommandeMarche): string {
        return [c.prenomAgriculteur, c.nomAgriculteur].filter(Boolean).join(' ') || 'Farmer ' + c.agriculteurId;
    }
    produits(c: CommandeMarche): string {
        return (c.lignesCommandes ?? []).map(l => l.nomProduit).join(', ') || '—';
    }
    quantites(c: CommandeMarche): string {
        const quantites = new Map<string, number>();
        for (const l of c.lignesCommandes ?? []) {
            const unite = l.unite?.trim() || '';
            quantites.set(unite, (quantites.get(unite) ?? 0) + Number(l.qte));
        }
        return [...quantites].map(([u, q]) => `${q} ${u}`.trim()).join(' · ') || '—';
    }
    livraison(idCommande: number): string {
        if (this.transportIndisponible) return 'Unavailable';
        const livraisons = this.livraisons.get(idCommande);
        return livraisons?.map(l => this.libelleLivraison(l.statut)).join(' · ') || '—';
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