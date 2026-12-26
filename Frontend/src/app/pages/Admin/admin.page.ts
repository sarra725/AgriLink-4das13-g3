import { CommonModule } from '@angular/common';
import { Component, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Role } from '../../enumeration/role';
import { ADMIN_ROLES, AdminActivity, AdminStatus, AdminUser, DEMO_ACTIVITY, DEMO_TRENDS, DEMO_USERS, MODULE_STATS } from './admin-data';

type View = 'overview' | 'users' | 'roles' | 'modules' | 'activity';
type Dialog = 'detail' | 'edit' | 'add' | 'delete';

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin.page.html',
  styleUrl: './admin.page.css'
})
export class AdminPageComponent {
  readonly roles = ADMIN_ROLES;
  readonly modules = MODULE_STATS;
  readonly statuses: AdminStatus[] = ['ACTIVE', 'INACTIVE', 'PENDING'];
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
  ];
  users = DEMO_USERS.map(u => ({ ...u }));
  activity = DEMO_ACTIVITY.map(a => ({ ...a }));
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
  draft: AdminUser | null = null;
  formError = '';
  notice = '';
  private nextId = Math.max(...this.users.map(u => u.id)) + 1;
  private activityId = Math.max(...this.activity.map(a => a.id)) + 1;
  private noticeTimer?: ReturnType<typeof setTimeout>;

  get pageTitle(): string { return this.nav.find(n => n.id === this.view)?.label ?? 'Overview'; }
  get activeCount(): number { return this.users.filter(u => u.status === 'ACTIVE').length; }
  get pendingCount(): number { return this.users.filter(u => u.status === 'PENDING').length; }
  get inactiveCount(): number { return this.users.filter(u => u.status === 'INACTIVE').length; }
  get activePercent(): number { return this.users.length ? Math.round(100 * this.activeCount / this.users.length) : 0; }
  get trend() { return DEMO_TRENDS[this.period]; }
  get chartMax(): number { return Math.max(1, ...this.trend.map(t => Math.max(t.orders, t.deliveries))); }
  get chartOrders(): number { return this.trend.reduce((sum, t) => sum + t.orders, 0); }
  get chartDeliveries(): number { return this.trend.reduce((sum, t) => sum + t.deliveries, 0); }
  get roleGradient(): string {
    if (!this.users.length) return '#e7e6dd';
    let start = 0;
    return 'conic-gradient(' + this.roles.map(r => {
      const end = start + this.roleCount(r.value) / this.users.length * 100;
      const part = `${this.roleColors[r.value]} ${start}% ${end}%`;
      start = end;
      return part;
    }).join(', ') + ')';
  }
  get filteredUsers(): AdminUser[] {
    const term = this.query.trim().toLowerCase();
    return this.users.filter(u => (
      (this.roleFilter === 'ALL' || u.role === this.roleFilter) &&
      (this.statusFilter === 'ALL' || u.status === this.statusFilter) &&
      (!term || [u.firstName, u.lastName, u.email, u.location, u.organization, String(u.id)].join(' ').toLowerCase().includes(term))
    )).sort((a, b) => this.sort === 'name' ? this.fullName(a).localeCompare(this.fullName(b)) :
      this.sort === 'role' ? this.roleLabel(a.role).localeCompare(this.roleLabel(b.role)) || a.id - b.id :
      b.joined.localeCompare(a.joined) || b.id - a.id);
  }
  get totalPages(): number { return Math.max(1, Math.ceil(this.filteredUsers.length / this.pageSize)); }
  get visibleUsers(): AdminUser[] { return this.filteredUsers.slice((this.page - 1) * this.pageSize, this.page * this.pageSize); }
  get recentUsers(): AdminUser[] { return [...this.users].sort((a,b) => b.joined.localeCompare(a.joined) || b.id - a.id).slice(0, 5); }
  get visibleActivity(): AdminActivity[] { return this.activity.filter(a => this.activityFilter === 'ALL' || a.category === this.activityFilter); }

  navigate(view: View): void { this.view = view; this.mobileOpen = false; window.scrollTo({ top: 0, behavior: 'auto' }); }
  filterByRole(role: Role): void { this.roleFilter = role; this.statusFilter = 'ALL'; this.query = ''; this.resetPage(); this.navigate('users'); }
  reviewPending(): void { this.statusFilter = 'PENDING'; this.roleFilter = 'ALL'; this.query = ''; this.resetPage(); this.navigate('users'); }
  resetPage(): void { this.page = 1; }
  clearFilters(): void { this.query = ''; this.roleFilter = 'ALL'; this.statusFilter = 'ALL'; this.sort = 'recent'; this.resetPage(); }
  changePage(step: number): void { this.page = Math.min(this.totalPages, Math.max(1, this.page + step)); }
  roleCount(role: Role): number { return this.users.filter(u => u.role === role).length; }
  roleLabel(role: Role): string { return this.roles.find(r => r.value === role)?.label ?? role; }
  statusLabel(status: AdminStatus): string { return status[0] + status.slice(1).toLowerCase(); }
  fullName(u: AdminUser): string { return `${u.firstName} ${u.lastName}`; }
  initials(u: AdminUser): string { return (u.firstName.charAt(0) + u.lastName.charAt(0)).toUpperCase(); }
  formatDate(date: string): string { return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date)); }
  barHeight(n: number): string { return 100 * n / this.chartMax + '%'; }

  openDetail(user: AdminUser): void { this.selected = user; this.dialog = 'detail'; this.formError = ''; }
  openEdit(user: AdminUser): void { this.selected = user; this.draft = { ...user }; this.formError = ''; this.dialog = 'edit'; }
  openAdd(): void {
    this.selected = null;
    this.draft = { id: 0, firstName: '', lastName: '', email: '', phone: '', location: '', organization: '', role: Role.CLIENT, status: 'ACTIVE', joined: new Date().toISOString().slice(0,10) };
    this.formError = ''; this.dialog = 'add';
  }
  askDelete(user: AdminUser): void { this.selected = user; this.dialog = 'delete'; this.formError = ''; }
  closeDialog(): void { this.dialog = null; this.selected = null; this.draft = null; this.formError = ''; }
  @HostListener('document:keydown.escape') escape(): void { this.closeDialog(); this.mobileOpen = false; }
  saveUser(): void {
    if (!this.draft) return;
    const draft = { ...this.draft, firstName: this.draft.firstName.trim(), lastName: this.draft.lastName.trim(), email: this.draft.email.trim().toLowerCase(), phone: this.draft.phone.trim(), location: this.draft.location.trim(), organization: this.draft.organization.trim() };
    if (!draft.firstName || !draft.lastName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) {
      this.formError = 'Enter a first name, last name and valid email address.'; return;
    }
    if (this.users.some(u => u.id !== draft.id && u.email.toLowerCase() === draft.email)) { this.formError = 'This email address already exists.'; return; }
    if (this.dialog === 'add') {
      draft.id = this.nextId++;
      this.users = [...this.users, draft];
      this.log('User created', this.fullName(draft), 'USER');
      this.toast('User created in demo data.');
    } else {
      const previous = this.users.find(u => u.id === draft.id);
      if (!previous) return;
      this.users = this.users.map(u => u.id === draft.id ? draft : u);
      this.log(previous.role !== draft.role ? 'Role updated' : 'User updated', this.fullName(draft) + ' · ' + this.roleLabel(draft.role), previous.role !== draft.role ? 'ROLE' : 'USER');
      this.toast('User information updated.');
    }
    this.closeDialog(); this.page = Math.min(this.page, this.totalPages);
  }
  toggleStatus(user: AdminUser): void {
    const status: AdminStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const updated = { ...user, status };
    this.users = this.users.map(u => u.id === user.id ? updated : u);
    if (this.selected?.id === user.id) this.selected = updated;
    this.log(status === 'ACTIVE' ? 'Account activated' : 'Account deactivated', this.fullName(user), 'USER');
    this.toast(status === 'ACTIVE' ? 'Account activated.' : 'Account deactivated.');
    this.page = Math.min(this.page, this.totalPages);
  }
  deleteUser(): void {
    if (!this.selected) return;
    const user = this.selected;
    this.users = this.users.filter(u => u.id !== user.id);
    this.log('User deleted', this.fullName(user), 'USER');
    this.closeDialog(); this.page = Math.min(this.page, this.totalPages); this.toast('User removed from demo data.');
  }
  exportUsers(): void {
    const escape = (value: string | number): string => {
      const raw = String(value);
      const safe = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    const rows = [['ID','First name','Last name','Email','Phone','Location','Organization','Role','Status','Joined'], ...this.filteredUsers.map(u => [u.id,u.firstName,u.lastName,u.email,u.phone,u.location,u.organization,u.role,u.status,u.joined])];
    const blob = new Blob(['\ufeff' + rows.map(row => row.map(escape).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'agrilink-demo-users.csv'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.log('User list exported', this.filteredUsers.length + ' demo accounts', 'SYSTEM'); this.toast('CSV export downloaded.');
  }
  private log(title: string, detail: string, category: AdminActivity['category']): void {
    this.activity = [{ id: this.activityId++, title, detail, category, date: new Date().toISOString() }, ...this.activity];
  }
  private toast(message: string): void {
    this.notice = message;
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice = '', 3500);
  }
}
