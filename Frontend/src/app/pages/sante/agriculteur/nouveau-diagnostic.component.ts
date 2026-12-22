import { Component, OnInit, inject, signal } from '@angular/core';
import { SanteService } from '../../../shared/sante/sante.service';
import { Culture, Diagnostic, Ferme, Plante, SymptomePlante } from '../../../shared/sante/sante.models';
import { lireFormulaire, messageErreur } from '../../../shared/sante/sante.outils';
import { ResultatComponent } from './resultat.component';

/**
 * Agriculteur : faire un diagnostic en 3 étapes sur le même écran.
 * 1. pas de diagnostic         -> choisir la plante et la ferme
 * 2. diagnostic IN_PROGRESS    -> cocher les symptômes
 * 3. diagnostic COMPLETED      -> lire le résultat
 */
@Component({
  selector: 'app-sante-nouveau-diagnostic',
  standalone: true,
  imports: [ResultatComponent],
  templateUrl: './nouveau-diagnostic.component.html',
})
export class NouveauDiagnosticComponent implements OnInit {
  private sante = inject(SanteService);

  plantes = signal<Plante[]>([]);
  fermes = signal<Ferme[]>([]);
  cultures = signal<Culture[]>([]); // cultures de la ferme choisie (exploitation-service)
  charge = signal(false); // true quand la liste des fermes est arrivée
  questions = signal<SymptomePlante[]>([]);
  diagnostic = signal<Diagnostic | null>(null);
  enCours = signal(false); // true pendant une requête : les boutons sont bloqués
  erreur = signal('');
  agriculteurId = this.sante.agriculteurId;

  ngOnInit(): void {
    this.sante.plantesActives().subscribe({
      next: (liste) => this.plantes.set(liste),
      error: (e) => this.echec(e),
    });
    this.sante.mesFermes().subscribe({
      next: (liste) => {
        this.fermes.set(liste);
        this.charge.set(true);
        if (liste.length > 0) {
          this.chargerCultures(liste[0].id); // la première ferme est choisie par défaut
        }
      },
      error: (e) => this.echec(e),
    });

    // Bouton « Continuer » de l'historique
    const commence = this.sante.diagnosticAContinuer();
    if (commence) {
      this.sante.diagnosticAContinuer.set(null);
      this.ouvrirQuestionnaire(commence);
    }
  }

  // ---------- étape 1 ----------

  /** Quand l'agriculteur change de ferme, on recharge les cultures de cette ferme. */
  changerFerme(liste: HTMLSelectElement): void {
    this.chargerCultures(Number(liste.value));
  }

  private chargerCultures(fermeId: number): void {
    this.cultures.set([]);
    this.sante.culturesDeLaFerme(fermeId).subscribe({
      next: (liste) => {
        // Une culture récoltée ne peut plus être malade : on ne la propose pas
        const encoreEnTerre: Culture[] = [];
        for (const culture of liste) {
          if (culture.statut !== 'RECOLTEE') {
            encoreEnTerre.push(culture);
          }
        }
        this.cultures.set(encoreEnTerre);
      },
      // La culture est facultative : si exploitation-service ne répond pas, on garde seulement le choix « aucune »
      error: () => this.cultures.set([]),
    });
  }

  demarrer(evenement: Event, formulaire: HTMLFormElement): void {
    evenement.preventDefault();
    this.debut();
    const demande: Record<string, unknown> = lireFormulaire(formulaire);
    demande['userId'] = this.sante.agriculteurId(); // le numéro choisi dans le menu
    this.sante.demarrerDiagnostic(demande).subscribe({
      next: (diagnostic) => this.ouvrirQuestionnaire(diagnostic),
      error: (e) => this.echec(e),
    });
  }

  private ouvrirQuestionnaire(diagnostic: Diagnostic): void {
    this.debut();
    this.sante.questionnaire(diagnostic.plantId).subscribe({
      next: (liste) => {
        this.questions.set(liste);
        this.diagnostic.set(diagnostic);
        this.enCours.set(false);
      },
      error: (e) => this.echec(e),
    });
  }

  // ---------- étape 2 ----------

  estCoche(question: SymptomePlante): boolean {
    return this.diagnostic()!.observedSymptomIds.includes(question.symptomId);
  }

  /** Chaque case cochée ou décochée est enregistrée tout de suite. */
  basculer(question: SymptomePlante, caseACocher: HTMLInputElement): void {
    const id = this.diagnostic()!.id;
    const requete = caseACocher.checked
      ? this.sante.cocher(id, question.symptomId)
      : this.sante.decocher(id, question.symptomId);

    this.debut();
    requete.subscribe({
      next: (diagnostic) => {
        this.diagnostic.set(diagnostic);
        this.enCours.set(false);
      },
      error: (e) => {
        caseACocher.checked = !caseACocher.checked; // rien n'est enregistré : on remet la case comme avant
        this.echec(e);
      },
    });
  }

  lancer(): void {
    this.debut();
    this.sante.lancerDiagnostic(this.diagnostic()!.id).subscribe({
      next: (diagnostic) => {
        this.diagnostic.set(diagnostic);
        this.enCours.set(false);
        window.scrollTo({ top: 0 });
      },
      error: (e) => this.echec(e),
    });
  }

  // ---------- étape 3 ----------

  recommencer(): void {
    this.diagnostic.set(null);
    this.questions.set([]);
    this.erreur.set('');
  }

  private debut(): void {
    this.enCours.set(true);
    this.erreur.set('');
  }

  private echec(e: unknown): void {
    this.enCours.set(false);
    this.erreur.set(messageErreur(e));
  }
}
