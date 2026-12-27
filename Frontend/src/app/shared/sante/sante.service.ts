import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, map, of } from 'rxjs';
import { URL_SANTE } from './sante-api.config';
import { SessionService } from '../../services/session.service';
import { Culture, Diagnostic, Ferme, Maladie, Plante, Regle, Symptome, SymptomePlante, Traitement } from './sante.models';

/** Tous les appels au microservice Santé des cultures, à travers la Gateway. Le token est ajouté par l'interceptor. */
@Injectable({ providedIn: 'root' })
export class SanteService {
  private http = inject(HttpClient);
  private session = inject(SessionService);

    /** Id de l'agriculteur connecté : son id AuthService (authUserId).
     *  C'est le même id que exploitation-service utilise pour idAgriculteur (fermes créées dans « Our Farm »). */
    readonly agriculteurId = computed(() => this.session.user()?.authUserId ?? 0);

  /** Diagnostic commencé que l'agriculteur veut continuer (bouton « Continuer » de l'historique). */
  readonly diagnosticAContinuer = signal<Diagnostic | null>(null);

  // ---------- les 4 sortes de requêtes ----------

  private get<T>(url: string): Observable<T> {
    return this.http.get<T>(url);
  }
  private post<T>(url: string, corps: unknown): Observable<T> {
    return this.http.post<T>(url, corps);
  }
  private put<T>(url: string, corps: unknown): Observable<T> {
    return this.http.put<T>(url, corps);
  }
  private delete<T>(url: string): Observable<T> {
    return this.http.delete<T>(url);
  }

  // ---------- administrateur : plantes ----------

  plantes(): Observable<Plante[]> {
    return this.get(URL_SANTE + '/admin/plants');
  }
  ajouterPlante(plante: object): Observable<Plante> {
    return this.post(URL_SANTE + '/admin/plants', plante);
  }
  modifierPlante(id: number, plante: object): Observable<Plante> {
    return this.put(URL_SANTE + '/admin/plants/' + id, plante);
  }
  desactiverPlante(id: number): Observable<void> {
    return this.delete(URL_SANTE + '/admin/plants/' + id);
  }

  // ---------- administrateur : symptômes ----------

  symptomes(): Observable<Symptome[]> {
    return this.get(URL_SANTE + '/admin/symptoms');
  }
  ajouterSymptome(symptome: object): Observable<Symptome> {
    return this.post(URL_SANTE + '/admin/symptoms', symptome);
  }
  modifierSymptome(id: number, symptome: object): Observable<Symptome> {
    return this.put(URL_SANTE + '/admin/symptoms/' + id, symptome);
  }
  desactiverSymptome(id: number): Observable<void> {
    return this.delete(URL_SANTE + '/admin/symptoms/' + id);
  }

  // ---------- questionnaire d'une plante ----------

  /** Les symptômes d'une plante, dans l'ordre d'affichage. */
  questionnaire(planteId: number): Observable<SymptomePlante[]> {
    return this.get(URL_SANTE + '/plants/' + planteId + '/symptoms');
  }
  ajouterAuQuestionnaire(planteId: number, question: object): Observable<SymptomePlante> {
    return this.post(URL_SANTE + '/admin/plants/' + planteId + '/symptoms', question);
  }
  retirerDuQuestionnaire(planteId: number, symptomeId: number): Observable<void> {
    return this.delete(URL_SANTE + '/admin/plants/' + planteId + '/symptoms?symptomId=' + symptomeId);
  }

  // ---------- administrateur : traitements ----------

  traitements(): Observable<Traitement[]> {
    return this.get(URL_SANTE + '/admin/treatments');
  }
  ajouterTraitement(traitement: object): Observable<Traitement> {
    return this.post(URL_SANTE + '/admin/treatments', traitement);
  }
  modifierTraitement(id: number, traitement: object): Observable<Traitement> {
    return this.put(URL_SANTE + '/admin/treatments/' + id, traitement);
  }
  desactiverTraitement(id: number): Observable<void> {
    return this.delete(URL_SANTE + '/admin/treatments/' + id);
  }

  // ---------- administrateur : maladies ----------

  maladies(): Observable<Maladie[]> {
    return this.get(URL_SANTE + '/admin/diseases');
  }
  ajouterMaladie(maladie: object): Observable<Maladie> {
    return this.post(URL_SANTE + '/admin/diseases', maladie);
  }
  modifierMaladie(id: number, maladie: object): Observable<Maladie> {
    return this.put(URL_SANTE + '/admin/diseases/' + id, maladie);
  }
  desactiverMaladie(id: number): Observable<void> {
    return this.delete(URL_SANTE + '/admin/diseases/' + id);
  }

  // ---------- administrateur : règles et points ----------

  /** L'API donne les règles maladie par maladie : on les demande toutes et on les met dans une seule liste. */
  regles(maladies: Maladie[]): Observable<Regle[]> {
    if (maladies.length === 0) {
      return of([]);
    }
    const demandes = maladies.map(m => this.get<Regle[]>(URL_SANTE + '/admin/diseases/' + m.id + '/rules'));
    return forkJoin(demandes).pipe(map(listes => listes.flat()));
  }
  ajouterRegle(maladieId: number, regle: object): Observable<Regle> {
    return this.post(URL_SANTE + '/admin/diseases/' + maladieId + '/rules', regle);
  }
  supprimerRegle(regle: Regle): Observable<void> {
    return this.delete(URL_SANTE + '/admin/diseases/' + regle.diseaseId + '/rules/' + regle.id);
  }
  ajouterPoints(regleId: number, plantSymptomId: number, points: number): Observable<Regle> {
    return this.post(URL_SANTE + '/admin/rules/' + regleId + '/conditions', { plantSymptomId: plantSymptomId, weight: points });
  }
  retirerPoints(regleId: number, plantSymptomId: number): Observable<Regle> {
    return this.delete(URL_SANTE + '/admin/rules/' + regleId + '/conditions?plantSymptomId=' + plantSymptomId);
  }

  // ---------- agriculteur ----------

  plantesActives(): Observable<Plante[]> {
    return this.get(URL_SANTE + '/plants');
  }
  /** Les fermes de l'agriculteur : mon microservice les demande à exploitation-service (OpenFeign). */
  mesFermes(): Observable<Ferme[]> {
    return this.get(URL_SANTE + '/exploitation/fermes?idAgriculteur=' + this.agriculteurId());
  }
  /** Les cultures d'une ferme : même chemin, via mon microservice. */
  culturesDeLaFerme(fermeId: number): Observable<Culture[]> {
    return this.get(URL_SANTE + '/exploitation/cultures?idFerme=' + fermeId);
  }
  demarrerDiagnostic(demande: object): Observable<Diagnostic> {
    return this.post(URL_SANTE + '/diagnoses', demande);
  }
  cocher(diagnosticId: number, symptomeId: number): Observable<Diagnostic> {
    return this.post(URL_SANTE + '/diagnoses/' + diagnosticId + '/answers', { symptomId: symptomeId });
  }
  decocher(diagnosticId: number, symptomeId: number): Observable<Diagnostic> {
    return this.delete(URL_SANTE + '/diagnoses/' + diagnosticId + '/answers/' + symptomeId);
  }
  lancerDiagnostic(diagnosticId: number): Observable<Diagnostic> {
    return this.post(URL_SANTE + '/diagnoses/' + diagnosticId + '/run', {});
  }
  historique(): Observable<Diagnostic[]> {
    return this.get(URL_SANTE + '/diagnoses/history?userId=' + this.agriculteurId());
  }
}
