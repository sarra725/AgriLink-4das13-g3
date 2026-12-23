import { Component, OnInit, inject, signal } from '@angular/core';
import { switchMap, tap } from 'rxjs';
import { SanteService } from '../../../shared/sante/sante.service';
import { ConditionRegle, Maladie, Plante, Regle, SymptomePlante } from '../../../shared/sante/sante.models';
import { lireFormulaire, messageErreur } from '../../../shared/sante/sante.outils';

/**
 * Administrateur : les règles qui permettent de reconnaître une maladie.
 * Une règle = un type (ANY ou ALL), un seuil en %, et des points pour chaque symptôme.
 * Score = points des symptômes cochés / total des points x 100.
 */
@Component({
  selector: 'app-sante-regles',
  standalone: true,
  templateUrl: './regles.component.html',
})
export class ReglesComponent implements OnInit {
  private sante = inject(SanteService);

  maladies = signal<Maladie[]>([]);
  plantes = signal<Plante[]>([]);
  regles = signal<Regle[]>([]);
  regle = signal<Regle | null>(null); // la règle ouverte pour donner les points
  questions = signal<SymptomePlante[]>([]); // symptômes de la plante de cette règle
  message = signal('');
  erreur = signal('');

  ngOnInit(): void {
    this.charger();
    this.sante.plantesActives().subscribe({
      next: (liste) => this.plantes.set(liste),
      error: (e) => this.echec(e),
    });
  }

  charger(): void {
    this.sante.maladies().pipe(
      tap(maladies => this.maladies.set(maladies)),
      switchMap(maladies => this.sante.regles(maladies)),
    ).subscribe({
      next: (regles) => this.regles.set(regles),
      error: (e) => this.echec(e),
    });
  }

  // ---------- la règle ----------

  ajouterRegle(evenement: Event, formulaire: HTMLFormElement): void {
    evenement.preventDefault();
    const donnees = lireFormulaire(formulaire);
    this.sante.ajouterRegle(Number(donnees['maladieId']), donnees).subscribe({
      next: (regle) => {
        this.succes('La règle « ' + regle.name + ' » est créée. Donnez maintenant les points des symptômes.');
        formulaire.reset();
        this.charger();
        this.ouvrir(regle);
      },
      error: (e) => this.echec(e),
    });
  }

  supprimer(regle: Regle): void {
    if (!confirm('Supprimer la règle « ' + regle.name + ' » et ses points ?')) {
      return;
    }
    this.sante.supprimerRegle(regle).subscribe({
      next: () => {
        this.succes('La règle « ' + regle.name + ' » est supprimée.');
        if (this.regle()?.id === regle.id) {
          this.regle.set(null);
        }
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  // ---------- les points ----------

  ouvrir(regle: Regle): void {
    this.regle.set(regle);
    this.questions.set([]);
    // Une règle concerne une seule plante : celle de ses symptômes. Sans symptôme, on propose la première plante.
    const planteId = regle.plantId ?? this.plantes()[0]?.id;
    if (planteId) {
      this.choisirPlante(planteId);
    }
    // La carte des points est en bas de la page : on descend jusqu'à elle dès qu'elle est affichée.
    setTimeout(() => document.getElementById('points-regle')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  choisirPlante(id: number): void {
    this.sante.questionnaire(id).subscribe({
      next: (liste) => this.questions.set(liste),
      error: (e) => this.echec(e),
    });
  }

  /** Les symptômes de la plante qui n'ont pas encore de points dans cette règle. */
  symptomesDisponibles(): SymptomePlante[] {
    const conditions = this.regle()?.conditions ?? [];
    return this.questions().filter(q => !conditions.some(c => c.plantSymptomId === q.id));
  }

  totalPoints(): number {
    let total = 0;
    for (const condition of this.regle()?.conditions ?? []) {
      total = total + condition.weight;
    }
    return total;
  }

  ajouterPoints(evenement: Event, formulaire: HTMLFormElement): void {
    evenement.preventDefault();
    const donnees = lireFormulaire(formulaire);
    this.sante.ajouterPoints(this.regle()!.id, Number(donnees['plantSymptomId']), Number(donnees['points'])).subscribe({
      next: (regle) => this.pointsChanges(regle),
      error: (e) => this.echec(e),
    });
  }

  retirerPoints(condition: ConditionRegle): void {
    this.sante.retirerPoints(this.regle()!.id, condition.plantSymptomId).subscribe({
      next: (regle) => this.pointsChanges(regle),
      error: (e) => this.echec(e),
    });
  }

  private pointsChanges(regle: Regle): void {
    this.regle.set(regle);
    this.succes('Les points de la règle « ' + regle.name + ' » sont à jour.');
    this.charger();
  }

  private succes(texte: string): void {
    this.message.set(texte);
    this.erreur.set('');
  }

  private echec(e: unknown): void {
    this.erreur.set(messageErreur(e));
    this.message.set('');
  }
}
