import { DatePipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, HostListener, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { EMPTY, Subscription, catchError, switchMap, timer } from 'rxjs';
import { Role } from '../../enumeration/role';
import { Notification } from '../../models/notification';
import { BasketService } from '../../services/basket.service';
import { NotificationService } from '../../services/notification.service';
import { SessionService } from '../../services/session.service';

interface LienMenu { label: string; url: string; roles: Role[] | 'tous'; exact?: boolean; }
interface LienCompte { label: string; url: string; fragment?: string; icone: 'commandes' | 'cartes' | 'ferme' | 'sante' | 'livraison' | 'admin'; }
/**
 * En-tête commun à toutes les pages d'AgriLink (sauf l'espace admin, qui a sa barre latérale).
 * - logo, menu principal adapté au rôle, menu du compte (ou Sign in / Register) ;
 * - notifications (client et agriculteur) et panier (client), sur toutes les pages ;
 *   la boutique garde les siens ([actionsCommunes]="false") car elle ouvre le panier et les commandes sur place ;
 * - <ng-content select="[header-actions]"> : boutons propres à une page ;
 * - <ng-content> : sous-menu propre à une page (ex. Our Farm), affiché sous la barre.
 * Les classes (site-header, navbar, account-…) sont celles de public/css/style.css.
 */
@Component({
    selector: 'app-site-header',
    standalone: true,
    imports: [RouterLink, RouterLinkActive, DatePipe],
    template: `
        <!-- ==================== BARRE VERTE COMMUNE ==================== -->
        <div class="topbar is-open">
            <div class="container topbar-inner">
                <p>
                    <span aria-hidden="true" class="status-dot"></span>
                    AgriLink Marketplace
                </p>
                <p class="topbar-note">
                    <svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
                         stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 21v-9"></path>
                        <path d="M12 12C12 8 9 6 4.8 6c0 4 3 6 7.2 6z"></path>
                        <path d="M12 10.2c0-3.6 2.6-6.2 7.2-6.2 0 4-3 6.2-7.2 6.2z"></path>
                    </svg>
                    {{ messageBandeau() }}
                </p>
                <p>Grow together. Trade better.</p>
            </div>
        </div>
<header class="site-header" data-sticky-header="" [class.is-scrolled]="defile()">
  <nav aria-label="Main" class="navbar navbar-expand-lg">
    <div class="container">
      <a aria-label="AgriLink, home" class="brand" routerLink="/">
        <svg aria-hidden="true" class="brand-mark" viewBox="0 0 48 48">
          <clipPath id="sh-logo-clip"><circle cx="24" cy="24" r="23"></circle></clipPath>
          <g clip-path="url(#sh-logo-clip)">
            <rect height="48" style="fill:var(--green-800)" width="48"></rect>
            <circle cx="24" cy="27" r="9.5" style="fill:var(--straw)"></circle>
            <rect height="21" style="fill:var(--soil)" width="48" y="27"></rect>
            <path d="M24 27 1 48M24 27 12 48M24 27v21M24 27l12 21M24 27l23 21" style="fill:none;stroke:var(--straw);stroke-width:1.8;opacity:.6"></path>
          </g>
          <circle cx="24" cy="24" r="22.2" style="fill:none;stroke:var(--straw);stroke-width:1.4;opacity:.5"></circle>
        </svg>
        <span class="brand-text">
          <span class="brand-name">AgriLink</span>
          <span class="brand-sub">Grow · Connect · Trade · Deliver</span>
        </span>
      </a>

      <div class="header-actions">
        <!-- Boutons propres à la page -->
        <ng-content select="[header-actions]" />

        @if (actionsCommunes() && avecNotifications()) {
          <!-- ==================== NOTIFICATIONS ==================== -->
          <div class="notification-wrapper">
            <button type="button" class="notification-btn" aria-label="Notifications"
                    [attr.aria-expanded]="notifOuvert()" (click)="basculerNotifications()">
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
                   stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>
              </svg>
              @if (nonLues() > 0) {
                <span class="notification-count">{{ nonLues() > 99 ? '99+' : nonLues() }}</span>
              }
            </button>

            @if (notifOuvert()) {
              <div class="notification-dropdown">
                <div class="notification-header">
                  <div>
                    <h5>Notifications</h5>
                    <small>{{ nonLues() }} unread notifications</small>
                  </div>
                  <button type="button" class="notification-close" aria-label="Close notifications"
                          (click)="notifOuvert.set(false)">&times;</button>
                </div>

                @if (nonLues() > 0) {
                  <div class="notification-actions">
                    <button type="button" (click)="toutMarquerLu()">Mark all as read</button>
                  </div>
                }

                <div class="notification-list">
                  @if (notifChargement()) {
                    <div class="notification-empty">Loading notifications...</div>
                  } @else if (notifErreur()) {
                    <div class="notification-empty text-danger">{{ notifErreur() }}</div>
                  } @else {
                    @for (n of notifications(); track n.id) {
                      <div class="notification-item" [class.unread]="!n.lue">
                        <div class="notification-icon">{{ iconeNotification(n.type) }}</div>
                        <div class="notification-content">
                          <strong>{{ n.titre }}</strong>
                          <p>{{ n.message }}</p>
                          <small>{{ n.dateCreation | date:'dd MMM yyyy, HH:mm' }}</small>
                          @if (n.commandeId) {
                              
                            <button type="button" class="notification-view-order" (click)="voirCommande(n)">
                              View order
                              <svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>
                            </button>
                          }
                          @if (!n.lue) {
                            <button type="button" class="notification-read-btn" (click)="marquerLu(n)">Mark as read</button>
                          }
                        </div>
                        @if (!n.lue) { <span class="notification-dot"></span> }
                      </div>
                    } @empty {
                      <div class="notification-empty">
                        <div class="notification-empty-icon">🔔</div>
                        <strong>No notifications yet</strong>
                        <p>{{ session.isAgriculteur() ? 'New customer orders will appear here.' : 'Updates about your orders will appear here.' }}</p>
                      </div>
                    }
                  }
                </div>

                <div class="notification-footer">
                  <span class="notification-online"></span>
                  Automatically updated
                </div>
              </div>
            }
          </div>
        }

        @if (actionsCommunes() && session.isClient()) {
          <!-- ==================== PANIER (ouvre le panier de la boutique) ==================== -->
          <a class="cart-btn" routerLink="/shop" [queryParams]="{ basket: 'open' }"
             [attr.aria-label]="'Open basket, ' + basket.count() + ' items'">
            <svg aria-hidden="true" class="ico" viewBox="0 0 24 24">
              <path d="M3 10h18l-1.6 8.4A2 2 0 0 1 17.4 20H6.6a2 2 0 0 1-2-1.6L3 10z"></path>
              <path d="M8 10l3-6M16 10l-3-6M9 14v3M12 14v3M15 14v3"></path>
            </svg>
            <span class="cart-count" [class.is-empty]="basket.count() === 0">{{ basket.count() }}</span>
          </a>
        }

        @if (session.isAuthenticated()) {
          <div class="account-menu" (keydown.escape)="compteOuvert.set(false)">
            <button type="button" class="account-trigger" (click)="compteOuvert.set(!compteOuvert())"
                    [attr.aria-expanded]="compteOuvert()" aria-controls="sh-account-dropdown" aria-label="Open account menu">
              <span class="account-avatar">{{ initiale() }}</span>
              <span class="account-trigger-text">
                <strong class="account-name">{{ session.user()?.prenom || session.user()?.email }}</strong>
                <small class="account-role">{{ libelleRole() }}</small>
              </span>
              <svg class="account-chevron" [class.rotated]="compteOuvert()" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                   stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>
            </button>

            @if (compteOuvert()) {
              <div id="sh-account-dropdown" class="account-dropdown">
                <div class="account-information">
                  <span class="account-avatar account-avatar-lg">{{ initiale() }}</span>
                  <div class="account-details">
                    <strong>{{ nomAffiche() }}</strong>                    <small>{{ libelleRole() }} account</small>
                  </div>
                </div>
                               @for (l of liensCompte(); track l.label) {
                  <a [routerLink]="l.url" [fragment]="l.fragment" (click)="ouvrirLienCompte(l)">
                    <svg class="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
                         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      @switch (l.icone) {
                        @case ('cartes') { <rect x="2" y="5" width="20" height="14" rx="3"></rect><path d="M2 10h20M6 15h4"></path> }
                        @case ('ferme') { <path d="M3.5 10.5 12 4l8.5 6.5V20h-17z"></path><path d="M9 20v-6h6v6"></path> }
                        @case ('sante') { <path d="M12 21v-9"></path><path d="M12 12C12 8 9 6 4.8 6c0 4 3 6 7.2 6z"></path><path d="M12 10.2c0-3.6 2.6-6.2 7.2-6.2 0 4-3 6.2-7.2 6.2z"></path> }
                        @case ('livraison') { <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"></path><circle cx="7" cy="18" r="2"></circle><circle cx="17" cy="18" r="2"></circle> }
                        @case ('admin') { <rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect> }
                        @default { <rect x="5" y="4" width="14" height="18" rx="2"></rect><rect x="9" y="2" width="6" height="4" rx="1"></rect><path d="M9 10h6M9 14h6M9 18h4"></path> }
                      }
                    </svg>
                    <span>{{ l.label }}</span>
                    <svg class="account-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg>
                  </a>
                }
                <div class="account-divider"></div>
                <button type="button" class="account-logout" (click)="deconnexion()">
                  <svg class="account-menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
                       stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M10 17l5-5-5-5"></path><path d="M15 12H3"></path><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"></path>
                  </svg>
                  <span>Sign out</span>
                </button>
              </div>
            }
          </div>
        }

        <button aria-controls="main-nav" aria-expanded="false" aria-label="Open menu" class="navbar-toggler"
                data-bs-target="#main-nav" data-bs-toggle="collapse" type="button">
          <span class="toggler-bar"></span><span class="toggler-bar"></span><span class="toggler-bar"></span>
        </button>
      </div>

      <div class="collapse navbar-collapse" id="main-nav">
        <ul class="navbar-nav">
          @for (l of liens(); track l.url) {
            <li class="nav-item">
              <a class="nav-link" [routerLink]="l.url" routerLinkActive="active" ariaCurrentWhenActive="page"
                 [routerLinkActiveOptions]="{ exact: !!l.exact }">{{ l.label }}</a>
            </li>
          }
        </ul>
        @if (!session.isAuthenticated()) {
          <a class="btn btn-green nav-cta" routerLink="/login">Sign in</a>
        }
      </div>
    </div>
  </nav>

  <!-- Sous-menu propre à la page -->
  <ng-content />
</header>
`,
})
export class SiteHeaderComponent {
    readonly session = inject(SessionService);
    readonly basket = inject(BasketService);
    private readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);
    private readonly element = inject(ElementRef<HTMLElement>);

    /** false sur la boutique, qui affiche ses propres notifications et son panier. */
    readonly actionsCommunes = input(true);

    readonly compteOuvert = signal(false);
    readonly defile = signal(false);
    /** Phrase du milieu de la barre verte, selon le rôle. */
    readonly messageBandeau = computed(() => {
        switch (this.session.role() as Role | null) {
            case Role.AGRICULTEUR: return 'Manage your farm, sell your harvest';
            case Role.TRANSPORTEUR: return 'Deliver fresh produce across Tunisia';
            case Role.ADMIN: return 'Platform administration';
            default: return 'From local farms to your doorstep';
        }
    });

    // ==================== NOTIFICATIONS ====================
    readonly notifOuvert = signal(false);
    readonly notifications = signal<Notification[]>([]);
    readonly notifChargement = signal(false);
    readonly notifErreur = signal('');
    readonly nonLues = computed(() => this.notifications().filter(n => !n.lue).length);
    /** Les notifications du Marché concernent les clients et les agriculteurs. */
    readonly avecNotifications = computed(() => this.session.isClient() || this.session.isAgriculteur());
    private abonnementNotifs?: Subscription;

    constructor() {
        // Démarre (ou arrête) l'actualisation quand l'utilisateur ou son rôle change.
        effect(() => {
            const actif = this.actionsCommunes() && this.avecNotifications();
            const id = actif ? this.session.user()?.id : undefined;
            this.abonnementNotifs?.unsubscribe();
            this.notifications.set([]);
            if (id != null) {
                this.demarrerNotifications(id);
            }
        });
        inject(DestroyRef).onDestroy(() => this.abonnementNotifs?.unsubscribe());
    }

    private demarrerNotifications(userId: number): void {
        this.notifChargement.set(true);
        this.notifErreur.set('');
        this.abonnementNotifs = timer(0, 5000).pipe(
            switchMap(() => this.notificationService.getNotifications(userId).pipe(
                catchError(() => {
                    this.notifErreur.set('Unable to load notifications.');
                    this.notifChargement.set(false);
                    return EMPTY;
                })
            ))
        ).subscribe(data => {
            this.notifications.set(data);
            this.notifChargement.set(false);
            this.notifErreur.set('');
        });
    }

    basculerNotifications(): void {
        this.notifOuvert.update(v => !v);
        this.compteOuvert.set(false);
    }

    marquerLu(n: Notification): void {
        if (n.lue) return;
        this.notificationService.markAsRead(n.id, this.session.userId()).subscribe({
            next: maj => this.notifications.update(items => items.map(i => i.id === maj.id ? maj : i)),
            error: () => this.notifErreur.set('Unable to update notification.'),
        });
    }

    toutMarquerLu(): void {
        this.notificationService.markAllAsRead(this.session.userId()).subscribe({
            next: () => this.notifications.update(items => items.map(i => ({ ...i, lue: true }))),
            error: () => this.notifErreur.set('Unable to update notifications.'),
        });
    }

    /** La commande s'ouvre dans la boutique (comme depuis « My orders »). */
    voirCommande(n: Notification): void {
        this.notifOuvert.set(false);
        this.marquerLu(n);
        this.router.navigate(['/shop'], { queryParams: { orderId: n.commandeId } });
    }

    iconeNotification(type: string): string {
        switch (type) {
            case 'NOUVELLE_COMMANDE': return '🛒';
            case 'COMMANDE_ACCEPTEE': return '✓';
            case 'COMMANDE_REFUSEE': return '✕';
            case 'COMMANDE_ANNULEE': return '⚠';
            case 'PAIEMENT_EFFECTUE': return '💳';
            case 'LIVRAISON_DEMARREE': return '🚚';
            case 'LIVRAISON_TERMINEE': return '📦';
            default: return '🔔';
        }
    }

    /** Menu principal : chaque lien n'apparaît que pour les rôles qui peuvent ouvrir la page ('tous' = aussi sans compte). */
    private readonly menu: LienMenu[] = [
        { label: 'Home', url: '/', roles: 'tous', exact: true },
        { label: 'Our Farm', url: '/exploitation', roles: [Role.AGRICULTEUR] },
        { label: 'Crop Health', url: '/sante', roles: [Role.AGRICULTEUR] },
        { label: 'Farm shop', url: '/shop', roles: [Role.CLIENT, Role.AGRICULTEUR] },
        { label: 'Deliveries', url: '/transport', roles: [Role.TRANSPORTEUR] },
        { label: 'Community', url: '/community', roles: 'tous' },
        { label: 'Administration', url: '/admin', roles: [Role.ADMIN] },
    ];

    /** Connecté : les liens de son rôle. Visiteur : toutes les pages publiques et celles qui mènent à la connexion. */
    readonly liens = computed(() => {
        const role = this.session.role() as Role | null;
        return this.menu.filter(l => l.roles === 'tous' || (role ? l.roles.includes(role) : l.url !== '/admin'));
    });

    /** Raccourcis du menu du compte, selon le rôle. */
    readonly liensCompte = computed<LienCompte[]>(() => {
        switch (this.session.role() as Role | null) {
            case Role.CLIENT: return [
                { label: 'My orders', url: '/my-orders', icone: 'commandes' },
                { label: 'Payment methods', url: '/payment-methods', icone: 'cartes' },
            ];
            case Role.AGRICULTEUR: return [
                { label: 'My farms', url: '/exploitation', icone: 'ferme' },
                { label: 'Manage orders', url: '/manage-orders', icone: 'commandes' },
                { label: 'Crop diagnosis', url: '/sante', icone: 'sante' },
            ];
                        case Role.TRANSPORTEUR: return [
                { label: 'My deliveries', url: '/transport', fragment: 'livraisons', icone: 'livraison' },
                { label: 'My profile', url: '/transport', fragment: 'gestion', icone: 'livraison' },
                { label: 'Incidents', url: '/transport', fragment: 'incidents', icone: 'livraison' },
            ];
            case Role.ADMIN: return [{ label: 'Administration', url: '/admin', icone: 'admin' }];
            default: return [];
        }
    });
    ouvrirLienCompte(l: LienCompte): void {
        this.compteOuvert.set(false);
        const id = l.fragment;
        if (id) {
            setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 400);
        }
    }
     nomAffiche(): string {
        const u = this.session.user();
        const prenom = (u?.prenom || '').trim();
        const nom = (u?.nom || '').trim();
        if (this.session.role() === 'TRANSPORTEUR' && prenom && prenom.toLowerCase() === nom.toLowerCase()) {
            return prenom;
        }
        return `${prenom} ${nom}`.trim() || u?.email || '';
    }

    initiale(): string {
      
        const u = this.session.user();
        return ((u?.prenom || u?.email || 'U').charAt(0)).toUpperCase();
    }

    libelleRole(): string {
        return ({ CLIENT: 'Customer', AGRICULTEUR: 'Farmer', TRANSPORTEUR: 'Carrier', ADMIN: 'Administrator' } as Record<string, string>)[
        this.session.role() ?? ''] ?? '';
    }

    async deconnexion(): Promise<void> {
        this.compteOuvert.set(false);
        this.notifOuvert.set(false);
        this.abonnementNotifs?.unsubscribe();
        await this.session.logout();
        await this.router.navigateByUrl('/login');
    }

    @HostListener('window:scroll')
    surDefilement(): void {
        this.defile.set(window.scrollY > 24);
    }

    /** Un clic en dehors du menu du compte ou des notifications les ferme. */
    @HostListener('document:click', ['$event'])
    surClic(event: MouseEvent): void {
        const cible = event.target as Node;
        const menu = this.element.nativeElement.querySelector('.account-menu');
        if (this.compteOuvert() && menu && !menu.contains(cible)) {
            this.compteOuvert.set(false);
        }
        const notifs = this.element.nativeElement.querySelector('.notification-wrapper');
        if (this.notifOuvert() && notifs && !notifs.contains(cible)) {
            this.notifOuvert.set(false);
        }
    }
}