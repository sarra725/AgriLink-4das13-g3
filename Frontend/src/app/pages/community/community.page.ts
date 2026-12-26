import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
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
  readonly trendingPosts = signal<PostResponse[]>([]);
  readonly stats = signal<any>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly toast = signal<string | null>(null);
  readonly page = signal(0);
  readonly totalPages = signal(0);

  readonly activeTab = signal<'feed' | 'trending' | 'stats'>('feed');
  readonly selectedCategory = signal<string>('Toutes');
  searchQuery = '';

  readonly categories = [
    'Toutes',
    'Agriculture biologique',
    'Irrigation',
    'Élevage',
    'Maladies des plantes',
    'Matériel agricole',
    'Conseils et astuces',
    'Questions et réponses',
    'Expériences agricoles',
    'Environnement',
    'Récoltes',
  ];

  readonly filteredPosts = computed(() => {
    const list = this.activeTab() === 'trending' ? this.trendingPosts() : this.posts();
    const cat = this.selectedCategory();
    const q = this.searchQuery.trim().toLowerCase();
    return list.filter((p) => {
      const matchCat = cat === 'Toutes' || p.categorie === cat;
      const matchQuery =
        !q ||
        p.titre.toLowerCase().includes(q) ||
        p.contenu.toLowerCase().includes(q) ||
        (p.hashtags || '').toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  });

  // New post form
  newTitre = '';
  newContenu = '';
  newCategorie = 'Conseils et astuces';
  newHashtags = '';
  previewImages: string[] = [];
  readonly submitting = signal(false);

  // Comments per post
  readonly expandedPostId = signal<number | null>(null);
  readonly commentaires = signal<Record<number, CommentaireResponse[]>>({});
  newCommentaire: Record<number, string> = {};

  ngOnInit(): void {
    this.loadPosts();
    this.loadTrending();
    this.loadStats();
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.defile.set(window.scrollY > 12);
  }

  showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(null), 3000);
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

  loadTrending(): void {
    this.communityService.getTrendingPosts().subscribe({
      next: (list) => this.trendingPosts.set(list),
    });
  }

  loadStats(): void {
    this.communityService.getStats().subscribe({
      next: (s) => this.stats.set(s),
    });
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;
    Array.from(input.files).forEach((file) => {
      if (file.size > 2 * 1024 * 1024) {
        this.showToast('Image trop volumineuse (max 2 Mo)');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this.previewImages.push(reader.result);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  removeImage(index: number): void {
    this.previewImages.splice(index, 1);
  }

  suggestHashtags(): void {
    const text = `${this.newTitre} ${this.newContenu}`.trim();
    if (!text) return;
    this.communityService.suggestHashtags(text).subscribe({
      next: (tags) => {
        this.newHashtags = tags.join(' ');
        this.showToast('Hashtags suggérés par IA');
      },
    });
  }

  createPost(brouillon = false): void {
    const titre = this.newTitre.trim();
    const contenu = this.newContenu.trim();
    if (!titre || !contenu) return;

    this.submitting.set(true);
    this.communityService
      .createPost(titre, contenu, this.newCategorie, this.newHashtags, this.previewImages, brouillon)
      .subscribe({
        next: () => {
          this.newTitre = '';
          this.newContenu = '';
          this.newHashtags = '';
          this.previewImages = [];
          this.submitting.set(false);
          this.showToast(brouillon ? 'Brouillon enregistré' : 'Publication créée !');
          this.loadPosts(0);
          this.loadTrending();
          this.loadStats();
        },
        error: () => {
          this.error.set('Erreur lors de la création de la publication.');
          this.submitting.set(false);
        },
      });
  }

  deletePost(postId: number): void {
    if (!confirm('Supprimer cette publication ?')) return;
    this.communityService.deletePost(postId).subscribe({
      next: () => {
        this.showToast('Publication supprimée');
        this.loadPosts();
        this.loadStats();
      },
      error: () => this.error.set('Impossible de supprimer cette publication.'),
    });
  }

  toggleLike(post: PostResponse): void {
    this.communityService.likePost(post.id).subscribe({
      next: () => {
        this.loadPosts();
        this.loadTrending();
      },
      error: (err) => {
        if (err.status === 409) {
          this.communityService.unlikePost(post.id).subscribe({
            next: () => {
              this.loadPosts();
              this.loadTrending();
            },
          });
        }
      },
    });
  }

  toggleFavoris(post: PostResponse): void {
    this.communityService.addFavoris(post.id).subscribe({
      next: () => {
        this.showToast('Ajouté aux favoris');
        this.loadPosts();
      },
      error: (err) => {
        if (err.status === 409) {
          this.communityService.removeFavoris(post.id).subscribe({
            next: () => {
              this.showToast('Retiré des favoris');
              this.loadPosts();
            },
          });
        }
      },
    });
  }

  sharePost(post: PostResponse): void {
    const url = `${window.location.origin}/community?post=${post.id}`;
    navigator.clipboard?.writeText(url);
    this.showToast('Lien copié dans le presse-papier');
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

  relativeTime(dateStr: string): string {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "À l'instant";
    if (mins < 60) return `Il y a ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `Il y a ${hours} h`;
    const days = Math.floor(hours / 24);
    return `Il y a ${days} j`;
  }
}
