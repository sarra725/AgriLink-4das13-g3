import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PostResponse {
  id: number;
  titre: string;
  contenu: string;
  datePublication: string;
  populaire: number;
  userId: number;
  commentairesCount: number;
  likesCount: number;
  favorisCount: number;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface CommentaireResponse {
  id: number;
  contenu: string;
  dateCommentaire: string;
  userId: number;
  postId: number;
}

export interface LikeResponse {
  id: number;
  statut: boolean;
  userId: number;
  postId: number;
}

export interface FavorisResponse {
  id: number;
  dateAjout: string;
  userId: number;
  postId: number;
}

@Injectable({ providedIn: 'root' })
export class CommunityService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/publication/posts';  // modif par malek
  private getHeaders(): HttpHeaders {
    const userId = localStorage.getItem('userId') || '1';
    const userRoles = localStorage.getItem('userRoles') || 'AGRICULTEUR';
    return new HttpHeaders({
      'X-User-Id': userId,
      'X-User-Roles': userRoles,
    });
  }

  getPosts(page = 0, size = 10): Observable<PageResponse<PostResponse>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<PostResponse>>(this.baseUrl, { params });
  }

  getPostById(id: number): Observable<PostResponse> {
    return this.http.get<PostResponse>(`${this.baseUrl}/${id}`);
  }

  createPost(titre: string, contenu: string): Observable<PostResponse> {
    return this.http.post<PostResponse>(
      this.baseUrl,
      { titre, contenu },
      { headers: this.getHeaders() }
    );
  }

  updatePost(id: number, titre: string, contenu: string): Observable<PostResponse> {
    return this.http.put<PostResponse>(
      `${this.baseUrl}/${id}`,
      { titre, contenu },
      { headers: this.getHeaders() }
    );
  }

  deletePost(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`, { headers: this.getHeaders() });
  }

  getCommentaires(postId: number): Observable<CommentaireResponse[]> {
    return this.http.get<CommentaireResponse[]>(`${this.baseUrl}/${postId}/commentaires`);
  }

  addCommentaire(postId: number, contenu: string): Observable<CommentaireResponse> {
    return this.http.post<CommentaireResponse>(
      `${this.baseUrl}/${postId}/commentaires`,
      { contenu },
      { headers: this.getHeaders() }
    );
  }

  deleteCommentaire(postId: number, commentaireId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/${postId}/commentaires/${commentaireId}`,
      { headers: this.getHeaders() }
    );
  }

  likePost(postId: number): Observable<LikeResponse> {
    return this.http.post<LikeResponse>(
      `${this.baseUrl}/${postId}/likes`,
      {},
      { headers: this.getHeaders() }
    );
  }

  unlikePost(postId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${postId}/likes`, {
      headers: this.getHeaders(),
    });
  }

  addFavoris(postId: number): Observable<FavorisResponse> {
    return this.http.post<FavorisResponse>(
      `${this.baseUrl}/${postId}/favoris`,
      {},
      { headers: this.getHeaders() }
    );
  }

  removeFavoris(postId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${postId}/favoris`, {
      headers: this.getHeaders(),
    });
  }
}
