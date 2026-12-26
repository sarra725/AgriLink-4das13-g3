import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { CommentaireResponse, PostResponse } from '../../../services/community.service';
import { AdminCommunityService } from './admin-community.service';

/** Section « Community » de l'espace admin : modération des publications et des commentaires. */
@Component({
    selector: 'ag-admin-community',
    standalone: true,
    imports: [FormsModule, DatePipe],
    template: `
<section class="cm-heading">
  <div><h1>Community</h1><p>Publication microservice · moderation of posts and comments</p></div>
  <button type="button" class="cm-btn" (click)="charger()" [disabled]="chargement">{{ chargement ? 'Loading…' : '↻ Refresh' }}</button>
</section>

@if (erreur) { <div class="cm-alert cm-error" role="alert">{{ erreur }}<button type="button" (click)="erreur = ''">×</button></div> }
@if (notice) { <div class="cm-alert cm-ok" role="status">{{ notice }}<button type="button" (click)="notice = ''">×</button></div> }

<div class="cm-kpis">
  <article class="cm-card"><small>Posts</small><strong>{{ total }}</strong><span>{{ postsCetteSemaine }} this week</span></article>
  <article class="cm-card"><small>Comments</small><strong>{{ somme('commentairesCount') }}</strong><span>{{ sansReponse }} post(s) without comment</span></article>
  <article class="cm-card"><small>Likes</small><strong>{{ somme('likesCount') }}</strong><span>{{ somme('favorisCount') }} saved to favourites</span></article>
  <article class="cm-card"><small>Authors</small><strong>{{ auteurs }}</strong><span>distinct users who posted</span></article>
  @if (plusPopulaire; as p) {
    <article class="cm-card"><small>Most popular</small><strong class="cm-small">{{ p.titre }}</strong><span>{{ p.likesCount }} likes · {{ p.commentairesCount }} comments</span></article>
  }
</div>

<section class="cm-card cm-panel">
  <div class="cm-panel-head">
    <div><h2>Posts</h2><p>{{ filtres.length }} post(s)</p></div>
    <div class="cm-filters">
      <input type="search" placeholder="Search title, content, author #…" [(ngModel)]="recherche" aria-label="Search posts">
      <select [(ngModel)]="tri" aria-label="Sort posts"><option value="recent">Newest first</option><option value="populaire">Most popular</option><option value="commentes">Most commented</option></select>
    </div>
  </div>

  @for (p of filtres; track p.id) {
    <article class="cm-post">
      @if (enEdition?.id === p.id) {
        <form class="cm-edit" (ngSubmit)="enregistrer(p)">
          <input name="titre" [(ngModel)]="titreEdite" required maxlength="255" aria-label="Title">
          <textarea name="contenu" rows="4" [(ngModel)]="contenuEdite" required aria-label="Content"></textarea>
          <div class="cm-actions">
            <button type="button" class="cm-btn" (click)="enEdition = null">Cancel</button>
            <button type="submit" class="cm-btn cm-primary" [disabled]="enCours || !titreEdite.trim() || !contenuEdite.trim()">Save</button>
          </div>
        </form>
      } @else {
        <div class="cm-post-head">
          <div>
            <h3>{{ p.titre }}</h3>
            <div class="cm-muted">{{ p.authorName || 'Member' }} · {{ p.datePublication | date: 'dd/MM/yyyy HH:mm' }}</div>
          </div>
          <div class="cm-actions">
            <button type="button" class="cm-btn" (click)="basculerCommentaires(p)">{{ ouvert === p.id ? 'Hide' : 'Comments' }} ({{ p.commentairesCount }})</button>
            <button type="button" class="cm-btn" (click)="modifier(p)">Edit</button>
            <button type="button" class="cm-btn cm-danger" [disabled]="enCours" (click)="supprimerPost(p)">Delete</button>
          </div>
        </div>
        <p class="cm-content">{{ p.contenu }}</p>
        <div class="cm-stats"><span>♥ {{ p.likesCount }}</span><span>💬 {{ p.commentairesCount }}</span><span>★ {{ p.favorisCount }}</span></div>
      }

      @if (ouvert === p.id) {
        <div class="cm-comments">
          @if (chargementCommentaires) { <p class="cm-muted">Loading comments…</p> }
          @for (c of commentaires; track c.id) {
            <div class="cm-comment">
              <div><strong>{{ c.authorName || 'Member' }}</strong> <span class="cm-muted">{{ c.dateCommentaire | date: 'dd/MM HH:mm' }}</span><p>{{ c.contenu }}</p></div>
              <button type="button" class="cm-btn cm-danger" [disabled]="enCours" (click)="supprimerCommentaire(p, c)">Delete</button>
            </div>
          } @empty { @if (!chargementCommentaires) { <p class="cm-muted">No comment.</p> } }
        </div>
      }
    </article>
  } @empty { <p class="cm-empty">{{ chargement ? 'Loading posts…' : 'No post.' }}</p> }
</section>
<p class="cm-note">The publication service identifies the caller with the X-User-Id / X-User-Roles headers; the admin is sent as ADMINISTRATEUR, the role it allows to edit or delete any content.</p>
`,
    styles: [`
:host { display: block; }
.cm-heading { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; margin-bottom: 18px; }
.cm-heading h1 { font-size: 30px; }
.cm-heading p, .cm-panel-head p { margin: 4px 0 0; color: var(--ag-muted, #756d5f); font-size: 12.5px; }
.cm-card { background: var(--ag-paper, #fffbf2); border: 1px solid var(--ag-line, #e3dbcb); border-radius: 13px; }
.cm-kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; margin-bottom: 18px; }
.cm-kpis .cm-card { padding: 15px 16px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.cm-kpis small { color: var(--ag-muted, #756d5f); font-size: 12px; font-weight: 600; }
.cm-kpis strong { font-family: var(--font-display, Georgia, serif); font-size: 28px; color: var(--ag-forest, #1f4a33); }
.cm-kpis .cm-small { font-size: 17px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cm-kpis span { color: var(--ag-muted, #756d5f); font-size: 11.5px; }
.cm-panel { padding: 18px 20px; margin-bottom: 18px; }
.cm-panel h2 { font-size: 20px; }
.cm-panel-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 12px; flex-wrap: wrap; }
.cm-filters { display: flex; gap: 8px; flex-wrap: wrap; }
.cm-filters input, .cm-filters select, .cm-edit input, .cm-edit textarea { border: 1px solid var(--ag-line, #e3dbcb); border-radius: 8px; padding: 6px 10px; background: #fff; font: inherit; font-size: 13px; }
.cm-filters input { min-width: 240px; }
.cm-post { border-top: 1px dashed var(--ag-line, #e3dbcb); padding: 14px 0; }
.cm-post-head { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; }
.cm-post h3 { font-size: 17px; margin: 0; }
.cm-content { margin: 8px 0; font-size: 13.5px; white-space: pre-line; }
.cm-stats { display: flex; gap: 14px; color: var(--ag-muted, #756d5f); font-size: 12.5px; }
.cm-comments { margin: 10px 0 0 18px; padding-left: 14px; border-left: 2px solid var(--ag-line, #e3dbcb); }
.cm-comment { display: flex; justify-content: space-between; gap: 1rem; padding: 8px 0; font-size: 13px; }
.cm-comment p { margin: 3px 0 0; }
.cm-edit { display: flex; flex-direction: column; gap: 8px; }
.cm-actions { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.cm-muted { color: var(--ag-muted, #756d5f); font-size: 11.5px; }
.cm-empty { text-align: center; color: var(--ag-muted, #756d5f); padding: 22px; }
.cm-note { color: var(--ag-muted, #756d5f); font-size: 11.5px; }
.cm-btn { border: 1px solid var(--ag-forest, #1f4a33); background: transparent; color: var(--ag-forest, #1f4a33); border-radius: 999px; padding: 5px 12px; font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.cm-btn:disabled { opacity: .5; cursor: default; }
.cm-primary { background: var(--ag-forest, #1f4a33); color: #fff; }
.cm-danger { border-color: #a3412b; color: #a3412b; }
.cm-alert { display: flex; justify-content: space-between; gap: 1rem; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; font-size: 13px; }
.cm-alert button { border: 0; background: transparent; cursor: pointer; font-size: 16px; color: inherit; }
.cm-error { background: #fbe9e4; color: #8a3b2a; }
.cm-ok { background: #e6f1e1; color: #2f6b33; }
`],
})
export class AdminCommunityComponent implements OnInit {
    private readonly api = inject(AdminCommunityService);

    posts: PostResponse[] = [];
    total = 0;
    chargement = false;
    enCours = false;
    erreur = '';
    notice = '';
    recherche = '';
    tri: 'recent' | 'populaire' | 'commentes' = 'recent';

    ouvert: number | null = null;
    commentaires: CommentaireResponse[] = [];
    chargementCommentaires = false;

    enEdition: PostResponse | null = null;
    titreEdite = '';
    contenuEdite = '';

    ngOnInit(): void {
        this.charger();
    }

    charger(): void {
        this.chargement = true;
        this.api.posts().subscribe({
            next: (page) => {
                this.posts = page.content;
                this.total = page.totalElements;
                this.chargement = false;
            },
            error: (err: HttpErrorResponse) => {
                this.chargement = false;
                this.erreur = err.status === 0 || err.status === 503
                    ? 'Publication service unavailable (check that publication-service is UP in Eureka).' : messageErreur(err);
            },
        });
    }

    // ---------- indicateurs ----------
    somme(champ: 'likesCount' | 'commentairesCount' | 'favorisCount'): number { return this.posts.reduce((s, p) => s + (p[champ] ?? 0), 0); }
    get auteurs(): number { return new Set(this.posts.map(p => p.userId)).size; }
    get sansReponse(): number { return this.posts.filter(p => !p.commentairesCount).length; }
    get postsCetteSemaine(): number {
        const limite = Date.now() - 7 * 24 * 3600 * 1000;
        return this.posts.filter(p => new Date(p.datePublication).getTime() >= limite).length;
    }
    get plusPopulaire(): PostResponse | null {
        return [...this.posts].sort((a, b) => (b.likesCount + b.commentairesCount) - (a.likesCount + a.commentairesCount))[0] ?? null;
    }

    get filtres(): PostResponse[] {
        const terme = this.recherche.trim().toLowerCase();
        return this.posts
            .filter(p => !terme || [p.titre, p.contenu, p.authorName ?? ''].join(' ').toLowerCase().includes(terme))
            .sort((a, b) => this.tri === 'populaire' ? b.likesCount - a.likesCount
                : this.tri === 'commentes' ? b.commentairesCount - a.commentairesCount
                    : new Date(b.datePublication).getTime() - new Date(a.datePublication).getTime());
    }

    // ---------- modération ----------
    basculerCommentaires(p: PostResponse): void {
        if (this.ouvert === p.id) { this.ouvert = null; return; }
        this.ouvert = p.id;
        this.chargerCommentaires(p);
    }

    modifier(p: PostResponse): void {
        this.enEdition = p;
        this.titreEdite = p.titre;
        this.contenuEdite = p.contenu;
    }

    enregistrer(p: PostResponse): void {
        this.executer(this.api.modifierPost(p, this.titreEdite.trim(), this.contenuEdite.trim()), `Post “${this.titreEdite.trim()}” updated.`,
            () => { this.enEdition = null; this.charger(); });
    }

    supprimerPost(p: PostResponse): void {
        if (!confirm(`Delete the post “${p.titre}” with its comments, likes and favourites?`)) return;
        this.executer(this.api.supprimerPost(p.id), `Post “${p.titre}” deleted.`, () => {
            if (this.ouvert === p.id) this.ouvert = null;
            this.charger();
        });
    }

    supprimerCommentaire(p: PostResponse, c: CommentaireResponse): void {
        if (!confirm('Delete this comment?')) return;
        this.executer(this.api.supprimerCommentaire(p.id, c.id), 'Comment deleted.', () => {
            this.chargerCommentaires(p);
            this.charger();
        });
    }

    private chargerCommentaires(p: PostResponse): void {
        this.commentaires = [];
        this.chargementCommentaires = true;
        this.api.commentaires(p.id).subscribe({
            next: (c) => { this.commentaires = c; this.chargementCommentaires = false; },
            error: (err) => { this.chargementCommentaires = false; this.erreur = messageErreur(err); },
        });
    }

    private executer(appel: Observable<unknown>, message: string, ensuite: () => void): void {
        this.enCours = true;
        this.erreur = '';
        appel.subscribe({
            next: () => { this.enCours = false; this.notice = message; ensuite(); },
            error: (err: HttpErrorResponse) => {
                this.enCours = false;
                this.erreur = err.status === 403 ? 'The publication service refused the operation (ADMINISTRATEUR role expected).' : messageErreur(err);
            },
        });
    }
}

function messageErreur(err: HttpErrorResponse): string {
    const e = err.error;
    if (typeof e === 'string' && e.trim()) return e;
    return e?.detail || e?.message || e?.error || `Error ${err.status}`;
}