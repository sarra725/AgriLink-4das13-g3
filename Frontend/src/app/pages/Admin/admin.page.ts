import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { Role } from '../../enumeration/role';
import { SessionService } from '../../services/session.service';
import { AdminApiService, AuthStatistics, AuthUser, PlatformData } from './admin-api.service';
import { AdminExploitationComponent } from '../../exploitation/admin/admin-exploitation.component';
import { AdminMarcheComponent } from './marche/admin-marche.component';
import { AdminTransportComponent } from './transport/admin-transport.component';
import { AdminSanteComponent } from './sante/admin-sante.component';
import { AdminCommunityComponent } from './community/admin-community.component';
import { ADMIN_ROLES, AdminActivity, AdminDraft, AdminStatus, AdminUser, ModuleStat, TrendPoint } from './admin-data';

type View = 'overview' | 'users' | 'roles' | 'modules' | 'activity' | 'exploitation' | 'marche' | 'transport' | 'sante' | 'community';
type Dialog = 'detail' | 'edit' | 'add' | 'delete';

/** Administration : comptes du service Auth et chiffres lus dans les autres microservices (aucune donnée statique). */
@Component({
    selector: 'app-admin-page',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink, AdminExploitationComponent, AdminMarcheComponent, AdminTransportComponent, AdminSanteComponent, AdminCommunityComponent],
    templateUrl: './admin.page.html',
    styleUrl: './admin.page.css'
})
export class AdminPageComponent implements OnInit {
    @ViewChild(AdminMarcheComponent) private marcheView?: AdminMarcheComponent;
    readonly session = inject(SessionService);
    private readonly router = inject(Router);
    private readonly api = inject(AdminApiService);

    readonly roles = ADMIN_ROLES;
    readonly statuses: AdminStatus[] = ['ACTIVE', 'INACTIVE'];
    readonly roleColors: Record<Role, string> = {
        [Role.ADMIN]: '#775873', [Role.AGRICULTEUR]: '#4d7c4f',
        [Role.CLIENT]: '#d0a13d', [Role.TRANSPORTEUR]: '#65838f'
    };
    readonly nav: { id: View; label: string; icon: string }[] = [
        { id: 'overview', label: 'Overview', icon: '▦' },
        { id: 'users', label: 'Users', icon: '♙' },
        { id: 'roles', label: 'Roles & access', icon: '◇' },
        { id: 'modules', label: 'Platform statistics', icon: '▥' },
        { id: 'activity', label: 'Activity log', icon: '≋' },
        // Sections des microservices (API réservées à l'ADMIN)
        { id: 'exploitation', label: 'Farm management', icon: '❀' },
        { id: 'marche', label: 'Farm shop', icon: '⛁' },
        { id: 'transport', label: 'Transport', icon: '⛟' },
        { id: 'sante', label: 'Crop health', icon: '✚' },
        { id: 'community', label: 'Community', icon: '✎' },

    ];

    // ---------- données chargées depuis les API ----------
    users: AdminUser[] = [];
    stats: AuthStatistics | null = null;
    platform: PlatformData | null = null;
    chargement = true;
    erreurChargement = '';
    enCours = false;
    /** Actions faites par l'admin pendant cette session (ajoutées au journal). */
    private actionsAdmin: AdminActivity[] = [];

    // ---------- état de l'écran ----------
    view: View = 'overview';
    period: 'week' | 'month' = 'month';
    query = '';
    roleFilter: Role | 'ALL' = 'ALL';
    statusFilter: AdminStatus | 'ALL' = 'ALL';
    activityFilter: AdminActivity['category'] | 'ALL' = 'ALL';
    sort: 'recent' | 'name' | 'role' = 'recent';
    page = 1;
    readonly pageSize = 7;
    mobileOpen = false;
    dialog: Dialog | null = null;
    selected: AdminUser | null = null;
    draft: AdminDraft | null = null;
    formError = '';
    notice = '';
    private noticeTimer?: ReturnType<typeof setTimeout>;

    ngOnInit(): void {
        this.charger();
    }

    rafraichir(): void {
        if (this.view === 'marche' && this.marcheView) {
            this.marcheView.charger();
            return;
        }
        this.charger();
    }

    /** Recharge les comptes, les statistiques Auth et les chiffres des autres services. */
    charger(): void {
        this.chargement = true;
        this.erreurChargement = '';
        forkJoin({ users: this.api.users(), stats: this.api.statistics() }).subscribe({
            next: ({ users, stats }) => {
                this.users = users.map(versAdminUser);
                this.stats = stats;
                this.chargement = false;
                this.page = Math.min(this.page, this.totalPages);
                if (this.selected) {
                    this.selected = this.users.find(u => u.id === this.selected!.id) ?? null;
                }
            },
            error: (err: HttpErrorResponse) => {
                this.chargement = false;
                this.erreurChargement = err.status === 0 || err.status === 503
                    ? 'Service Auth injoignable : vérifiez qu’il est démarré et enregistré dans Eureka.'
                    : messageApi(err, 'Impossible de charger les comptes.');
            },
        });
        this.api.platform().subscribe(platform => this.platform = platform);
    }

    // ---------- en-tête ----------
    get initiales(): string {
        const u = this.session.user();
        const i = ((u?.prenom ?? '').charAt(0) + (u?.nom ?? '').charAt(0)).toUpperCase();
        return i || 'AD';
    }

    async seDeconnecter(): Promise<void> {
        await this.session.logout();
        await this.router.navigateByUrl('/login');
    }

    // ---------- indicateurs (service Auth) ----------
    get pageTitle(): string { return this.nav.find(n => n.id === this.view)?.label ?? 'Overview'; }
    get totalCount(): number { return this.stats?.totalUtilisateurs ?? this.users.length; }
    get activeCount(): number { return this.stats?.utilisateursActifs ?? this.users.filter(u => u.status === 'ACTIVE').length; }
    get inactiveCount(): number { return this.stats?.utilisateursInactifs ?? this.users.filter(u => u.status === 'INACTIVE').length; }
    get activePercent(): number { return this.totalCount ? Math.round(100 * this.activeCount / this.totalCount) : 0; }
    /** Comptes créés ces 7 derniers jours. */
    get newCount(): number {
        const limite = Date.now() - 7 * 24 * 3600 * 1000;
        return this.users.filter(u => u.joined && new Date(u.joined).getTime() >= limite).length;
    }

    roleCount(role: Role): number {
        if (this.stats) {
            switch (role) {
                case Role.ADMIN: return this.stats.nombreAdmins;
                case Role.AGRICULTEUR: return this.stats.nombreAgriculteurs;
                case Role.CLIENT: return this.stats.nombreClients;
                case Role.TRANSPORTEUR: return this.stats.nombreTransporteurs;
            }
        }
        return this.users.filter(u => u.role === role).length;
    }

    get roleGradient(): string {
        if (!this.totalCount) return '#e7e6dd';
        let start = 0;
        return 'conic-gradient(' + this.roles.map(r => {
            const end = start + this.roleCount(r.value) / this.totalCount * 100;
            const part = `${this.roleColors[r.value]} ${start}% ${end}%`;
            start = end;
            return part;
        }).join(', ') + ')';
    }

    // ---------- graphique des livraisons (Transport) ----------
    /** Livraisons regroupées par date prévue : 7 jours (par jour) ou 4 semaines. */
    get trend(): TrendPoint[] {
        const livraisons = (this.platform?.livraisons ?? []).filter(l => l.statut !== 'ANNULEE' && l.datePrevue);
        const jour = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        const demain = jour(new Date()) + 24 * 3600 * 1000;   // une commande du jour est prévue le lendemain
        const taille = this.period === 'week' ? 1 : 7;
        const nombre = this.period === 'week' ? 7 : 4;
        const points: TrendPoint[] = [];
        for (let i = nombre - 1; i >= 0; i--) {
            const fin = demain - i * taille * 24 * 3600 * 1000;
            const debut = fin - (taille - 1) * 24 * 3600 * 1000;
            const dansPeriode = livraisons.filter(l => {
                const t = jour(new Date(l.datePrevue!));
                return t >= debut && t <= fin;
            });
            const label = this.period === 'week'
                ? new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric' }).format(new Date(fin))
                : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date(debut));
            points.push({ label, planned: dansPeriode.length, delivered: dansPeriode.filter(l => l.statut === 'LIVREE').length });
        }
        return points;
    }
    get chartMax(): number { return Math.max(1, ...this.trend.map(t => Math.max(t.planned, t.delivered))); }
    get chartPlanned(): number { return this.trend.reduce((sum, t) => sum + t.planned, 0); }
    get chartDelivered(): number { return this.trend.reduce((sum, t) => sum + t.delivered, 0); }
    barHeight(n: number): string { return 100 * n / this.chartMax + '%'; }

    // ---------- chiffres des microservices ----------
    get modules(): ModuleStat[] {
        const p = this.platform;
        const livraisons = p?.livraisons ?? null;
        const livrees = livraisons?.filter(l => l.statut === 'LIVREE').length ?? 0;
        const stock = (p?.lots ?? []).reduce((s, l) => s + (l.quantiteDisponible ?? 0), 0);
        const interactions = (p?.posts?.content ?? []).reduce((s, x) => s + x.likesCount + x.commentairesCount, 0);
        return [
            { name: 'Farm management', description: 'Farms and harvest lots (Exploitation)', color: '#4d7c4f',
                primary: p?.fermes?.length ?? 0, unit: 'Farms', available: !!p?.fermes,
                secondary: p?.lots ? `${p.lots.length} lots · ${Math.round(stock)} kg in stock` : 'Lots unavailable' },
            { name: 'Crop health', description: 'Plant and disease catalogue (Santé)', color: '#b68a3d',
                primary: p?.maladies?.length ?? 0, unit: 'Diseases', available: !!p?.maladies,
                secondary: p?.plantes ? `${p.plantes.length} plants monitored` : 'Plants unavailable' },
            { name: 'Farm shop', description: 'All FarmShop orders', color: '#2a5e41',
                primary: p?.orders?.length ?? 0, unit: 'Orders', available: p?.orders != null,
                secondary: p?.orders ? `${p.orders.filter(o => o.montantPaye != null).length} paid orders` : 'Orders unavailable' },
            { name: 'Transport', description: 'Deliveries and fleet', color: '#607b82',
                primary: livraisons?.length ?? 0, unit: 'Deliveries', available: !!livraisons,
                secondary: `${p?.vehicules ? p.vehicules.length + ' vehicles · ' : ''}${livrees} delivered` },
            { name: 'Community', description: 'Publications and participation', color: '#a36c45',
                primary: p?.posts?.total ?? 0, unit: 'Posts', available: !!p?.posts,
                secondary: `${interactions} interactions` },
        ];
    }

    get deliveryDone(): number { return this.platform?.livraisons?.filter(l => l.statut === 'LIVREE').length ?? 0; }
    get deliveryTotal(): number { return this.platform?.livraisons?.filter(l => l.statut !== 'ANNULEE').length ?? 0; }
    get deliveryPercent(): number { return this.deliveryTotal ? Math.round(1000 * this.deliveryDone / this.deliveryTotal) / 10 : 0; }

    // ---------- journal d'activité ----------
    get activity(): AdminActivity[] {
        const inscriptions: AdminActivity[] = this.users.filter(u => u.joined).map(u => ({
            id: 'u' + u.id, category: 'USER', date: u.joined,
            title: `New ${this.roleLabel(u.role).toLowerCase()} account`, detail: `${this.fullName(u)} · ${u.email}`,
        }));
        const publications: AdminActivity[] = (this.platform?.posts?.content ?? []).map(post => ({
            id: 'p' + post.id, category: 'COMMUNITY', date: post.datePublication,
            title: 'New community post', detail: `${post.titre} · ${post.likesCount} likes · ${post.commentairesCount} comments`,
        }));
        return [...this.actionsAdmin, ...inscriptions, ...publications]
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
    get visibleActivity(): AdminActivity[] { return this.activity.filter(a => this.activityFilter === 'ALL' || a.category === this.activityFilter); }

    // ---------- liste des comptes ----------
    get filteredUsers(): AdminUser[] {
        const term = this.query.trim().toLowerCase();
        return this.users.filter(u => (
            (this.roleFilter === 'ALL' || u.role === this.roleFilter) &&
            (this.statusFilter === 'ALL' || u.status === this.statusFilter) &&
            (!term || [u.firstName, u.lastName, u.email, u.location, u.organization, String(u.id)].join(' ').toLowerCase().includes(term))
        )).sort((a, b) => this.sort === 'name' ? this.fullName(a).localeCompare(this.fullName(b)) :
            this.sort === 'role' ? this.roleLabel(a.role).localeCompare(this.roleLabel(b.role)) || a.id - b.id :
                (b.joined || '').localeCompare(a.joined || '') || b.id - a.id);
    }
    get totalPages(): number { return Math.max(1, Math.ceil(this.filteredUsers.length / this.pageSize)); }
    get visibleUsers(): AdminUser[] { return this.filteredUsers.slice((this.page - 1) * this.pageSize, this.page * this.pageSize); }
    get recentUsers(): AdminUser[] { return [...this.users].sort((a, b) => (b.joined || '').localeCompare(a.joined || '') || b.id - a.id).slice(0, 5); }

    navigate(view: View): void { this.view = view; this.mobileOpen = false; window.scrollTo({ top: 0, behavior: 'auto' }); }
    filterByRole(role: Role): void { this.roleFilter = role; this.statusFilter = 'ALL'; this.query = ''; this.resetPage(); this.navigate('users'); }
    showInactive(): void { this.statusFilter = 'INACTIVE'; this.roleFilter = 'ALL'; this.query = ''; this.resetPage(); this.navigate('users'); }
    resetPage(): void { this.page = 1; }
    clearFilters(): void { this.query = ''; this.roleFilter = 'ALL'; this.statusFilter = 'ALL'; this.sort = 'recent'; this.resetPage(); }
    changePage(step: number): void { this.page = Math.min(this.totalPages, Math.max(1, this.page + step)); }
    roleLabel(role: Role): string { return this.roles.find(r => r.value === role)?.label ?? role; }
    statusLabel(status: AdminStatus): string { return status[0] + status.slice(1).toLowerCase(); }
    fullName(u: AdminUser): string { return `${u.firstName} ${u.lastName}`.trim(); }
    initials(u: AdminUser): string { return ((u.firstName.charAt(0) + u.lastName.charAt(0)).toUpperCase()) || '?'; }
    formatDate(date: string): string {
        return date ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date)) : '—';
    }
    /** L'admin connecté ne peut pas se désactiver, changer son rôle ni se supprimer (règle du service Auth). */
    estMoi(u: AdminUser | null): boolean { return !!u && u.email.toLowerCase() === (this.session.user()?.email ?? '').toLowerCase(); }

    // ---------- fenêtres ----------
    openDetail(user: AdminUser): void { this.selected = user; this.dialog = 'detail'; this.formError = ''; }
    openEdit(user: AdminUser): void { this.selected = user; this.draft = { ...user, password: '' }; this.formError = ''; this.dialog = 'edit'; }
    openAdd(): void {
        this.selected = null;
        this.draft = { id: 0, firstName: '', lastName: '', email: '', phone: '', location: '', organization: '', role: Role.CLIENT,
            status: 'ACTIVE', joined: '', password: '' };
        this.formError = ''; this.dialog = 'add';
    }
    askDelete(user: AdminUser): void { this.selected = user; this.dialog = 'delete'; this.formError = ''; }
    closeDialog(): void { this.dialog = null; this.selected = null; this.draft = null; this.formError = ''; }
    @HostListener('document:keydown.escape') escape(): void { this.closeDialog(); this.mobileOpen = false; }

    // ---------- actions (service Auth) ----------
    saveUser(): void {
        if (!this.draft || this.enCours) return;
        const d = this.draft;
        const vide = (v: string) => v.trim() || null;
        if (!d.firstName.trim() || !d.lastName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) {
            this.formError = 'Enter a first name, last name and valid email address.'; return;
        }
        if (this.dialog === 'add') {
            if (d.password.length < 12) { this.formError = 'The password must contain at least 12 characters.'; return; }
            this.executer(this.api.create({
                nom: d.lastName.trim(), prenom: d.firstName.trim(), email: d.email.trim().toLowerCase(), password: d.password,
                role: d.role, telephone: vide(d.phone), adresse: vide(d.location), entreprise: vide(d.organization),
            }), 'User created', `${d.firstName} ${d.lastName} · ${this.roleLabel(d.role)}`, 'Account created.');
            return;
        }
        const avant = this.users.find(u => u.id === d.id);
        if (!avant) return;
        const appels: Observable<unknown>[] = [this.api.update(d.id, {
            nom: d.lastName.trim(), prenom: d.firstName.trim(), telephone: vide(d.phone), adresse: vide(d.location),
            imageUrl: null, entreprise: vide(d.organization),
        })];
        if (d.role !== avant.role) appels.push(this.api.changeRole(d.id, d.role));
        if (d.status !== avant.status) appels.push(d.status === 'ACTIVE' ? this.api.activate(d.id) : this.api.deactivate(d.id));
        this.executer(forkJoin(appels), d.role !== avant.role ? 'Role updated' : 'User updated',
            `${d.firstName} ${d.lastName} · ${this.roleLabel(d.role)}`, 'User information updated.');
    }

    toggleStatus(user: AdminUser): void {
        const activer = user.status !== 'ACTIVE';
        this.executer(activer ? this.api.activate(user.id) : this.api.deactivate(user.id),
            activer ? 'Account activated' : 'Account deactivated', this.fullName(user),
            activer ? 'Account activated.' : 'Account deactivated.', false);
    }

    deleteUser(): void {
        if (!this.selected) return;
        const user = this.selected;
        this.executer(this.api.remove(user.id), 'User deleted', this.fullName(user), 'Account deleted (deactivated in Auth).');
    }

    exportUsers(): void {
        const escape = (value: string | number): string => {
            const raw = String(value);
            const safe = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
            return '"' + safe.replace(/"/g, '""') + '"';
        };
        const rows = [[ 'First name', 'Last name', 'Email', 'Phone', 'Location', 'Organization', 'Role', 'Status', 'Joined'],
            ...this.filteredUsers.map(u => [ u.firstName, u.lastName, u.email, u.phone, u.location, u.organization, u.role, u.status, u.joined])];
        const blob = new Blob(['\ufeff' + rows.map(row => row.map(escape).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'agrilink-users.csv'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.toast('CSV export downloaded.');
    }

    /** Appelle le service Auth, puis recharge les données ; l'erreur du backend s'affiche dans la fenêtre ou en notification. */
    private executer(appel: Observable<unknown>, titre: string, detail: string, message: string, fermer = true): void {
        this.enCours = true;
        this.formError = '';
        appel.subscribe({
            next: () => {
                this.enCours = false;
                this.actionsAdmin = [{ id: 'a' + Date.now(), category: 'ADMIN', date: new Date().toISOString(), title: titre, detail },
                    ...this.actionsAdmin];
                if (fermer) this.closeDialog();
                this.toast(message);
                this.charger();
            },
            error: (err: HttpErrorResponse) => {
                this.enCours = false;
                const texte = messageApi(err, 'The Auth service refused the operation.');
                if (this.dialog === 'edit' || this.dialog === 'add' || this.dialog === 'delete') this.formError = texte;
                else this.toast(texte);
            },
        });
    }

    private toast(message: string): void {
        this.notice = message;
        clearTimeout(this.noticeTimer);
        this.noticeTimer = setTimeout(() => this.notice = '', 3500);
    }
}

/** User du service Auth → ligne affichée. */
function versAdminUser(u: AuthUser): AdminUser {
    return {
        id: u.id, firstName: u.prenom ?? '', lastName: u.nom ?? '', email: u.email ?? '',
        phone: u.telephone ?? '', location: u.adresse ?? '', organization: u.entreprise ?? '',
        role: u.role, status: u.actif ? 'ACTIVE' : 'INACTIVE', joined: u.dateCreation ?? '',
    };
}

/** Message d'erreur renvoyé par le backend (ResponseStatusException, validation…). */
function messageApi(err: HttpErrorResponse, defaut: string): string {
    const corps = err.error;
    if (typeof corps === 'string' && corps.trim()) return corps;
    return corps?.message || corps?.detail || corps?.error || defaut;
}