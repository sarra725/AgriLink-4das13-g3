import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { AdminOrder, AdminMarcheService } from './marche/admin-marche.service';
import { Role } from '../../enumeration/role';

/** Toutes les requêtes passent par la Gateway ; le token de l'admin est ajouté par auth.interceptor.ts. */
const GATEWAY = 'http://localhost:8080';
const AUTH = `${GATEWAY}/auth/api/auth`;

/** User renvoyé par le service Auth. */
export interface AuthUser {
    id: number;
    keycloakId: string;
    nom: string;
    prenom: string;
    email: string;
    telephone: string | null;
    adresse: string | null;
    imageUrl: string | null;
    dateCreation: string | null;
    actif: boolean;
    role: Role;
    entreprise: string | null;
}

export interface AuthStatistics {
    totalUtilisateurs: number;
    utilisateursActifs: number;
    utilisateursInactifs: number;
    nombreAdmins: number;
    nombreClients: number;
    nombreAgriculteurs: number;
    nombreTransporteurs: number;
}

export interface CreateUserRequest {
    nom: string;
    prenom: string;
    email: string;
    password: string;
    role: Role;
    telephone: string | null;
    adresse: string | null;
    entreprise: string | null;
}

export interface UpdateUserRequest {
    nom: string;
    prenom: string;
    telephone: string | null;
    adresse: string | null;
    imageUrl: string | null;
    entreprise: string | null;
}

/** Livraison renvoyée par Transport (seuls les champs utiles). */
export interface DeliveryRow {
    id: string;
    idCommande: number;
    datePrevue: string | null;
    statut: 'CREEE' | 'AFFECTEE' | 'EN_COURS' | 'LIVREE' | 'ECHOUEE' | 'ANNULEE';
}

export interface PostRow {
    id: number;
    titre: string;
    datePublication: string;
    likesCount: number;
    commentairesCount: number;
}

/** Données des autres services ; null = service injoignable (la carte l'indique). */
export interface PlatformData {
    orders: AdminOrder[] | null;
    fermes: unknown[] | null;
    lots: { quantiteDisponible: number }[] | null;
    plantes: unknown[] | null;
    maladies: unknown[] | null;
    livraisons: DeliveryRow[] | null;
    vehicules: unknown[] | null;
    posts: { total: number; content: PostRow[] } | null;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
    private readonly http = inject(HttpClient);
    private readonly marche = inject(AdminMarcheService);

    // ---------- Service Auth : comptes ----------

    users(): Observable<AuthUser[]> {
        return this.http.get<AuthUser[]>(`${AUTH}/users`);
    }

    statistics(): Observable<AuthStatistics> {
        return this.http.get<AuthStatistics>(`${AUTH}/users/statistiques`);
    }

    create(request: CreateUserRequest): Observable<AuthUser> {
        return this.http.post<AuthUser>(`${AUTH}/user`, request);
    }

    update(id: number, request: UpdateUserRequest): Observable<AuthUser> {
        return this.http.put<AuthUser>(`${AUTH}/user/${id}`, request);
    }

    changeRole(id: number, role: Role): Observable<AuthUser> {
        return this.http.patch<AuthUser>(`${AUTH}/user/${id}/role`, { role });
    }

    activate(id: number): Observable<AuthUser> {
        return this.http.patch<AuthUser>(`${AUTH}/user/${id}/activer`, {});
    }

    deactivate(id: number): Observable<AuthUser> {
        return this.http.patch<AuthUser>(`${AUTH}/user/${id}/desactiver`, {});
    }

    /** Suppression logique côté Auth : le compte est désactivé. */
    remove(id: number): Observable<void> {
        return this.http.delete<void>(`${AUTH}/user/${id}`);
    }

    // ---------- Autres microservices : chiffres de la plateforme ----------

    platform(): Observable<PlatformData> {
        return forkJoin({
            orders: this.marche.toutesLesCommandes().pipe(catchError(() => of(null))),
            fermes: this.lire<unknown[]>(`${GATEWAY}/exploitation/api/fermes`),
            lots: this.lire<{ quantiteDisponible: number }[]>(`${GATEWAY}/exploitation/api/lots`,
                new HttpParams().set('disponibles', 'false')),
            plantes: this.lire<unknown[]>(`${GATEWAY}/health/api/plants`),
            maladies: this.lire<unknown[]>(`${GATEWAY}/health/api/admin/diseases`),
            livraisons: this.lire<DeliveryRow[]>(`${GATEWAY}/transport/livraisons`),
            vehicules: this.lire<unknown[]>(`${GATEWAY}/transport/vehicules`),
            posts: this.lire<{ totalElements: number; content: PostRow[] }>(`${GATEWAY}/publication/posts`,
                new HttpParams().set('page', 0).set('size', 200))
                .pipe(map(page => page ? { total: page.totalElements, content: page.content } : null)),
        });
    }

    /** Un service arrêté ne bloque pas la page : sa valeur devient null. */
    private lire<T>(url: string, params?: HttpParams): Observable<T | null> {
        return this.http.get<T>(url, { params }).pipe(catchError(() => of(null)));
    }
}