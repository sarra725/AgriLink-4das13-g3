import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CommentaireResponse, PageResponse, PostResponse } from '../../../services/community.service';

const API = 'http://localhost:8080/publication/posts';

/**
 * Modération de la Communauté (publication-service), sans rien modifier dans le microservice.
 * Le service identifie l'appelant par les en-têtes X-User-Id / X-User-Roles (GatewayHeaderAuthFilter)
 * et autorise la modification ou la suppression de tout contenu au rôle ADMINISTRATEUR.
 */
@Injectable({ providedIn: 'root' })
export class AdminCommunityService {
    private readonly http = inject(HttpClient);

    private readonly enTetesAdmin = new HttpHeaders({ 'X-User-Id': '0', 'X-User-Roles': 'ADMINISTRATEUR' });

    /** Toutes les publications, les plus récentes d'abord (pages de 200). */
    posts(page = 0, size = 200): Observable<PageResponse<PostResponse>> {
        const params = new HttpParams().set('page', page).set('size', size).set('sort', 'datePublication,desc');
        return this.http.get<PageResponse<PostResponse>>(API, { params });
    }

    commentaires(idPost: number): Observable<CommentaireResponse[]> {
        return this.http.get<CommentaireResponse[]>(`${API}/${idPost}/commentaires`);
    }

    modifierPost(post: PostResponse, titre: string, contenu: string): Observable<PostResponse> {
        return this.http.put<PostResponse>(`${API}/${post.id}`, { titre, contenu }, { headers: this.enTetesAdmin });
    }

    supprimerPost(idPost: number): Observable<void> {
        return this.http.delete<void>(`${API}/${idPost}`, { headers: this.enTetesAdmin });
    }

    supprimerCommentaire(idPost: number, idCommentaire: number): Observable<void> {
        return this.http.delete<void>(`${API}/${idPost}/commentaires/${idCommentaire}`, { headers: this.enTetesAdmin });
    }

}