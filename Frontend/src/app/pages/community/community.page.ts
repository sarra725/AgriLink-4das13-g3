import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
  CommentaireResponse,
  CommunityService,
  PostResponse,
} from '../../services/community.service';
import {SiteHeaderComponent} from "../../shared/site-header/site-header.component";

@Component({
  selector: 'app-community-page',
  standalone: true,
    imports: [CommonModule, FormsModule, RouterModule, SiteHeaderComponent],
  templateUrl: './community.page.html',
  styleUrls: ['./community.page.css'],
})
export class CommunityPageComponent implements OnInit {
  private readonly communityService = inject(CommunityService);

  readonly defile = signal(false);
  readonly posts = signal<PostResponse[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly page = signal(0);
  readonly totalPages = signal(0);

  // New post form
  newTitre = '';
  newContenu = '';
  readonly submitting = signal(false);

  // Comments per post
  readonly expandedPostId = signal<number | null>(null);
  readonly commentaires = signal<Record<number, CommentaireResponse[]>>({});
  newCommentaire: Record<number, string> = {};

  ngOnInit(): void {
    this.loadPosts();
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.defile.set(window.scrollY > 12);
  }

  loadPosts(pageIndex = this.page()): void {
    this.loading.set(true);
    this.error.set(null);
    this.communityService.getPosts(pageIndex, 10).subscribe({
      next: (res) => {
        this.posts.set(res.content);
        this.page.set(res.number);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les publications. Vérifiez que la Gateway (8080) et publication-service sont démarrés.');
        this.loading.set(false);
      },
    });
  }

  createPost(): void {
    const titre = this.newTitre.trim();
    const contenu = this.newContenu.trim();
    if (!titre || !contenu) return;

    this.submitting.set(true);
    this.communityService.createPost(titre, contenu).subscribe({
      next: () => {
        this.newTitre = '';
        this.newContenu = '';
        this.submitting.set(false);
        this.loadPosts(0);
      },
      error: () => {
        this.error.set('Erreur lors de la création de la publication.');
        this.submitting.set(false);
      },
    });
  }

  deletePost(postId: number): void {
    this.communityService.deletePost(postId).subscribe({
      next: () => this.loadPosts(),
      error: () => this.error.set('Impossible de supprimer cette publication.'),
    });
  }

  toggleLike(post: PostResponse): void {
    this.communityService.likePost(post.id).subscribe({
      next: () => this.loadPosts(),
      error: (err) => {
        if (err.status === 409) {
          this.communityService.unlikePost(post.id).subscribe({
            next: () => this.loadPosts(),
          });
        }
      },
    });
  }

  toggleFavoris(post: PostResponse): void {
    this.communityService.addFavoris(post.id).subscribe({
      next: () => this.loadPosts(),
      error: (err) => {
        if (err.status === 409) {
          this.communityService.removeFavoris(post.id).subscribe({
            next: () => this.loadPosts(),
          });
        }
      },
    });
  }

  toggleComments(postId: number): void {
    if (this.expandedPostId() === postId) {
      this.expandedPostId.set(null);
      return;
    }
    this.expandedPostId.set(postId);
    this.loadComments(postId);
  }

  loadComments(postId: number): void {
    this.communityService.getCommentaires(postId).subscribe({
      next: (list) => {
        this.commentaires.update((map) => ({ ...map, [postId]: list }));
      },
    });
  }

  addCommentaire(postId: number): void {
    const contenu = (this.newCommentaire[postId] || '').trim();
    if (!contenu) return;

    this.communityService.addCommentaire(postId, contenu).subscribe({
      next: () => {
        this.newCommentaire[postId] = '';
        this.loadComments(postId);
        this.loadPosts();
      },
    });
  }

  deleteCommentaire(postId: number, commentaireId: number): void {
    this.communityService.deleteCommentaire(postId, commentaireId).subscribe({
      next: () => {
        this.loadComments(postId);
        this.loadPosts();
      },
    });
  }
}
