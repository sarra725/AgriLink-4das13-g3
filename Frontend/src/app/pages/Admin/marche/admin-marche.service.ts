import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';

const GATEWAY = 'http://localhost:8080';

export interface LigneAdmin {
    id: number;
    nomProduit: string;
    qte: number;
    unite: string;
}

export interface CommandeMarche {
    id: number;
    dateCommande: string;
    statut: 'EN_ATTENTE' | 'ACCEPTEE' | 'REFUSEE' | 'CONFIRMEE' | 'EN_PREPARATION' | 'EN_LIVRAISON' | 'LIVREE' | 'ANNULEE';
    clientId: number;
    agriculteurId: number;
    nomClient: string;
    prenomClient: string;
    nomAgriculteur: string;
    prenomAgriculteur: string;
    lignesCommandes: LigneAdmin[];
    adresseLivraison: string | null;
    montantTotal: number;
}

export interface AdminOrder {
    commande: CommandeMarche;
    montantPaye: number | null;
}

export interface LivraisonResume { id: string; idCommande: number; statut: string; }

@Injectable({ providedIn: 'root' })
export class AdminMarcheService {
    private readonly http = inject(HttpClient);

    toutesLesCommandes(): Observable<AdminOrder[]> {
        return this.http.get<AdminOrder[]>(`${GATEWAY}/marche/api/admin/commandes`).pipe(timeout(15000));
    }

    livraisons(): Observable<LivraisonResume[]> {
        return this.http.get<LivraisonResume[]>(`${GATEWAY}/transport/livraisons`).pipe(timeout(10000));
    }
}
