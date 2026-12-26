import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, firstValueFrom, forkJoin, of, throwError } from 'rxjs';

const GATEWAY = 'http://localhost:8080';

/** Commande renvoyée par la route interne du Marché (GET /interne/commandes/{id}) ; ids clients/vendeurs = ids du service Auth. */
export interface CommandeMarche {
    idCommande: number;
    statut: 'EN_ATTENTE' | 'ACCEPTEE' | 'REFUSEE' | 'CONFIRMEE' | 'EN_PREPARATION' | 'EN_LIVRAISON' | 'LIVREE' | 'ANNULEE';
    idClient: number | null;
    idVendeur: number | null;
    idLot: number | null;
    quantiteKg: number;
    adresseLivraison: string | null;
    montantTotal: number | null;
}

export interface LotResume { id: number; codeLot: string; produit: string; nomFerme?: string; }
export interface LivraisonResume { id: string; idCommande: number; statut: string; }

/** Résultat de la lecture des commandes : la liste, et si la lecture s'est arrêtée sur une erreur du Marché. */
export interface LectureCommandes { commandes: CommandeMarche[]; marcheIndisponible: boolean; }

/**
 * Le Marché n'a pas d'API admin : on n'utilise que ses routes déjà ouvertes, sans rien modifier chez lui.
 * GET /interne/commandes/{id} (public, utilisée aussi par Transport) est lue id par id,
 * par paquets, jusqu'à une série d'ids inexistants (404).
 */
@Injectable({ providedIn: 'root' })
export class AdminMarcheService {
    private readonly http = inject(HttpClient);

    /** Nombre d'ids lus en parallèle, et nombre d'ids 404 consécutifs après lesquels on s'arrête. */
    private readonly paquet = 10;
    private readonly arretApres = 20;
    private readonly maximum = 2000;

    async toutesLesCommandes(): Promise<LectureCommandes> {
        const commandes: CommandeMarche[] = [];
        let videsConsecutifs = 0;
        for (let debut = 1; debut <= this.maximum && videsConsecutifs < this.arretApres; debut += this.paquet) {
            const ids = Array.from({ length: this.paquet }, (_, i) => debut + i);
            let resultats: (CommandeMarche | null)[];
            try {
                resultats = await firstValueFrom(forkJoin(ids.map(id => this.commande(id))));
            } catch {
                return { commandes, marcheIndisponible: true };   // Marché arrêté ou erreur serveur
            }
            for (const c of resultats) {
                if (c) {
                    commandes.push(c);
                    videsConsecutifs = 0;
                } else {
                    videsConsecutifs++;
                }
            }
        }
        return { commandes: commandes.sort((a, b) => b.idCommande - a.idCommande), marcheIndisponible: false };
    }

    /** null si la commande n'existe pas (404) ; erreur si le Marché ne répond pas. Pas de token : route publique. */
    commande(id: number): Observable<CommandeMarche | null> {
        return this.http.get<CommandeMarche>(`${GATEWAY}/marche/interne/commandes/${id}`).pipe(
            catchError((err: HttpErrorResponse) => err.status === 404 ? of(null) : throwError(() => err)));
    }

    /** Lots (route publique d'Exploitation) : pour afficher le code et le produit de chaque commande. */
    lots(): Observable<LotResume[] | null> {
        return this.http.get<LotResume[]>(`${GATEWAY}/exploitation/api/lots`, { params: new HttpParams().set('disponibles', 'false') })
            .pipe(catchError(() => of(null)));
    }

    /** Livraisons (route publique de Transport) : état de livraison de chaque commande. */
    livraisons(): Observable<LivraisonResume[] | null> {
        return this.http.get<LivraisonResume[]>(`${GATEWAY}/transport/livraisons`).pipe(catchError(() => of(null)));
    }
}