import { Component, OnInit, inject, signal } from '@angular/core';
import { SanteService } from '../../../shared/sante/sante.service';
import { Plante, Symptome, SymptomePlante } from '../../../shared/sante/sante.models';
import { lireFormulaire, messageErreur } from '../../../shared/sante/sante.outils';

/** Administrateur : choisir quels symptômes l'agriculteur voit pour chaque plante. */
@Component({
  selector: 'app-sante-questionnaires',
  standalone: true,
  templateUrl: './questionnaires.component.html',
})
export class QuestionnairesComponent implements OnInit {
  private sante = inject(SanteService);

  plantes = signal<Plante[]>([]);
  symptomes = signal<Symptome[]>([]);
  plante = signal<Plante | null>(null); // la plante choisie
  questions = signal<SymptomePlante[]>([]);
  message = signal('');
  erreur = signal('');

  ngOnInit(): void {
    this.sante.plantesActives().subscribe({
      next: (liste) => {
        this.plantes.set(liste);
        if (liste.length > 0) {
          this.choisirPlante(liste[0].id);
        }
      },
      error: (e) => this.echec(e),
    });
    this.sante.symptomes().subscribe({
      next: (liste) => this.symptomes.set(liste.filter(s => s.active)),
      error: (e) => this.echec(e),
    });
  }

  choisirPlante(id: number): void {
    this.plante.set(this.plantes().find(p => p.id === id) ?? null);
    this.message.set('');
    this.erreur.set('');
    this.chargerQuestions();
  }

  chargerQuestions(): void {
    const plante = this.plante();
    if (!plante) {
      return;
    }
    this.sante.questionnaire(plante.id).subscribe({
      next: (liste) => this.questions.set(liste),
      error: (e) => this.echec(e),
    });
  }

  /** Les symptômes qui ne sont pas encore dans le questionnaire de la plante. */
  symptomesDisponibles(): Symptome[] {
    return this.symptomes().filter(s => !this.questions().some(q => q.symptomId === s.id));
  }

  ajouter(evenement: Event, formulaire: HTMLFormElement): void {
    evenement.preventDefault();
    this.sante.ajouterAuQuestionnaire(this.plante()!.id, lireFormulaire(formulaire)).subscribe({
      next: (question) => {
        this.message.set('"' + question.symptomName + '" is added to the questionnaire.');
        this.erreur.set('');
        formulaire.reset();
        this.chargerQuestions();
      },
      error: (e) => this.echec(e),
    });
  }

  retirer(question: SymptomePlante): void {
    this.sante.retirerDuQuestionnaire(question.plantId, question.symptomId).subscribe({
      next: () => {
        this.message.set('"' + question.symptomName + '" is removed from the questionnaire.');
        this.erreur.set('');
        this.chargerQuestions();
      },
      error: (e) => this.echec(e),
    });
  }

  private echec(e: unknown): void {
    this.erreur.set(messageErreur(e));
    this.message.set('');
  }
}
