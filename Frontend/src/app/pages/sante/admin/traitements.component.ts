import { Component, OnInit, inject, signal } from '@angular/core';
import { SanteService } from '../../../shared/sante/sante.service';
import { Traitement } from '../../../shared/sante/sante.models';
import { lireFormulaire, messageErreur, nomType, remplirFormulaire } from '../../../shared/sante/sante.outils';

/** Administrateur : les traitements, à relier ensuite aux maladies. */
@Component({
  selector: 'app-sante-traitements',
  standalone: true,
  templateUrl: './traitements.component.html',
})
export class TraitementsComponent implements OnInit {
  private sante = inject(SanteService);

  traitements = signal<Traitement[]>([]);
  enEdition = signal<Traitement | null>(null); // null = on ajoute, sinon on modifie
  message = signal('');
  erreur = signal('');

  types = ['CHEMICAL', 'BIOLOGICAL', 'CULTURAL', 'MECHANICAL', 'PREVENTIVE'];
  nomType = nomType;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.sante.traitements().subscribe({
      next: (liste) => this.traitements.set(liste),
      error: (e) => this.echec(e),
    });
  }

  enregistrer(evenement: Event, formulaire: HTMLFormElement): void {
    evenement.preventDefault(); // pas de rechargement de la page
    const traitement = this.enEdition();
    const donnees = lireFormulaire(formulaire);

    // En modification, on repart de l'objet existant pour ne perdre aucun champ.
    const requete = traitement
      ? this.sante.modifierTraitement(traitement.id, { ...traitement, ...donnees })
      : this.sante.ajouterTraitement(donnees);

    requete.subscribe({
      next: (resultat) => {
        this.succes('Le traitement « ' + resultat.name + ' » est enregistré.');
        this.annuler(formulaire);
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  modifier(traitement: Traitement, formulaire: HTMLFormElement): void {
    this.enEdition.set(traitement);
    remplirFormulaire(formulaire, traitement);
  }

  annuler(formulaire: HTMLFormElement): void {
    this.enEdition.set(null);
    formulaire.reset();
  }

  desactiver(traitement: Traitement): void {
    this.sante.desactiverTraitement(traitement.id).subscribe({
      next: () => {
        this.succes('Le traitement « ' + traitement.name + ' » est désactivé.');
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  reactiver(traitement: Traitement): void {
    this.sante.modifierTraitement(traitement.id, { ...traitement, active: true }).subscribe({
      next: () => {
        this.succes('Le traitement « ' + traitement.name + ' » est de nouveau actif.');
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
