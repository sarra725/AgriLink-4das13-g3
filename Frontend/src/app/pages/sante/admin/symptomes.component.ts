import { Component, OnInit, inject, signal } from '@angular/core';
import { SanteService } from '../../../shared/sante/sante.service';
import { Symptome } from '../../../shared/sante/sante.models';
import { lireFormulaire, messageErreur, remplirFormulaire } from '../../../shared/sante/sante.outils';

/** Administrateur : la liste des symptômes, valables pour toutes les plantes. */
@Component({
  selector: 'app-sante-symptomes',
  standalone: true,
  templateUrl: './symptomes.component.html',
})
export class SymptomesComponent implements OnInit {
  private sante = inject(SanteService);

  symptomes = signal<Symptome[]>([]);
  enEdition = signal<Symptome | null>(null); // null = on ajoute, sinon on modifie
  message = signal('');
  erreur = signal('');

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.sante.symptomes().subscribe({
      next: (liste) => this.symptomes.set(liste),
      error: (e) => this.echec(e),
    });
  }

  enregistrer(evenement: Event, formulaire: HTMLFormElement): void {
    evenement.preventDefault(); // pas de rechargement de la page
    const symptome = this.enEdition();
    const donnees = lireFormulaire(formulaire);

    // En modification, on repart de l'objet existant pour ne perdre aucun champ.
    const requete = symptome
      ? this.sante.modifierSymptome(symptome.id, { ...symptome, ...donnees })
      : this.sante.ajouterSymptome(donnees);

    requete.subscribe({
      next: (resultat) => {
        this.succes('Le symptôme « ' + resultat.name + ' » est enregistré.');
        this.annuler(formulaire);
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  modifier(symptome: Symptome, formulaire: HTMLFormElement): void {
    this.enEdition.set(symptome);
    remplirFormulaire(formulaire, symptome);
  }

  annuler(formulaire: HTMLFormElement): void {
    this.enEdition.set(null);
    formulaire.reset();
  }

  desactiver(symptome: Symptome): void {
    this.sante.desactiverSymptome(symptome.id).subscribe({
      next: () => {
        this.succes('Le symptôme « ' + symptome.name + ' » est désactivé.');
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  reactiver(symptome: Symptome): void {
    this.sante.modifierSymptome(symptome.id, { ...symptome, active: true }).subscribe({
      next: () => {
        this.succes('Le symptôme « ' + symptome.name + ' » est de nouveau actif.');
        this.charger();
      },
      error: (e) => this.echec(e),
    });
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
