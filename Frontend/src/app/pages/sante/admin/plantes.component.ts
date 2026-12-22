import { Component, OnInit, inject, signal } from '@angular/core';
import { SanteService } from '../../../shared/sante/sante.service';
import { Plante } from '../../../shared/sante/sante.models';
import { lireFormulaire, messageErreur, remplirFormulaire } from '../../../shared/sante/sante.outils';

/** Administrateur : ajouter, modifier, désactiver une plante. Seules les plantes actives sont visibles par l'agriculteur. */
@Component({
  selector: 'app-sante-plantes',
  standalone: true,
  templateUrl: './plantes.component.html',
})
export class PlantesComponent implements OnInit {
  private sante = inject(SanteService);

  plantes = signal<Plante[]>([]);
  enEdition = signal<Plante | null>(null); // null = on ajoute, sinon on modifie
  message = signal('');
  erreur = signal('');

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.sante.plantes().subscribe({
      next: (liste) => this.plantes.set(liste),
      error: (e) => this.echec(e),
    });
  }

  enregistrer(evenement: Event, formulaire: HTMLFormElement): void {
    evenement.preventDefault(); // pas de rechargement de la page
    const plante = this.enEdition();
    const donnees = lireFormulaire(formulaire);

    // En modification, on repart de l'objet existant pour ne perdre aucun champ.
    const requete = plante
      ? this.sante.modifierPlante(plante.id, { ...plante, ...donnees })
      : this.sante.ajouterPlante(donnees);

    requete.subscribe({
      next: (resultat) => {
        this.succes('La plante « ' + resultat.name + ' » est enregistrée.');
        this.annuler(formulaire);
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  modifier(plante: Plante, formulaire: HTMLFormElement): void {
    this.enEdition.set(plante);
    remplirFormulaire(formulaire, plante);
  }

  annuler(formulaire: HTMLFormElement): void {
    this.enEdition.set(null);
    formulaire.reset();
  }

  desactiver(plante: Plante): void {
    this.sante.desactiverPlante(plante.id).subscribe({
      next: () => {
        this.succes('La plante « ' + plante.name + ' » est désactivée.');
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  reactiver(plante: Plante): void {
    this.sante.modifierPlante(plante.id, { ...plante, active: true }).subscribe({
      next: () => {
        this.succes('La plante « ' + plante.name + ' » est de nouveau active.');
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
