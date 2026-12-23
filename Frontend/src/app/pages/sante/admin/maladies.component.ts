import { Component, OnInit, inject, signal } from '@angular/core';
import { SanteService } from '../../../shared/sante/sante.service';
import { Maladie, Traitement } from '../../../shared/sante/sante.models';
import { lireFormulaire, messageErreur, nomType, remplirFormulaire } from '../../../shared/sante/sante.outils';

/** Administrateur : les maladies et les traitements qui les soignent. */
@Component({
  selector: 'app-sante-maladies',
  standalone: true,
  templateUrl: './maladies.component.html',
})
export class MaladiesComponent implements OnInit {
  private sante = inject(SanteService);

  maladies = signal<Maladie[]>([]);
  enEdition = signal<Maladie | null>(null); // null = on ajoute, sinon on modifie
  traitements = signal<Traitement[]>([]);
  choisis = signal<number[]>([]); // ids des traitements cochés
  nomType = nomType;
  message = signal('');
  erreur = signal('');

  ngOnInit(): void {
    this.charger();
    this.sante.traitements().subscribe({
      next: (liste) => this.traitements.set(liste),
      error: (e) => this.echec(e),
    });
  }

  charger(): void {
    this.sante.maladies().subscribe({
      next: (liste) => this.maladies.set(liste),
      error: (e) => this.echec(e),
    });
  }

  enregistrer(evenement: Event, formulaire: HTMLFormElement): void {
    evenement.preventDefault(); // pas de rechargement de la page
    const maladie = this.enEdition();
    const donnees = { ...lireFormulaire(formulaire), treatmentIds: this.choisis() };

    // En modification, on repart de l'objet existant pour ne perdre aucun champ.
    const requete = maladie
      ? this.sante.modifierMaladie(maladie.id, { ...maladie, ...donnees })
      : this.sante.ajouterMaladie(donnees);

    requete.subscribe({
      next: (resultat) => {
        this.succes('La maladie « ' + resultat.name + ' » est enregistrée.');
        this.annuler(formulaire);
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  modifier(maladie: Maladie, formulaire: HTMLFormElement): void {
    this.enEdition.set(maladie);
    this.choisis.set(maladie.treatments.map(t => t.id));
    remplirFormulaire(formulaire, maladie);
  }

  annuler(formulaire: HTMLFormElement): void {
    this.enEdition.set(null);
    this.choisis.set([]);
    formulaire.reset();
  }

  /** Coche ou décoche un traitement. */
  basculer(id: number): void {
    if (this.choisis().includes(id)) {
      this.choisis.set(this.choisis().filter(autre => autre !== id));
    } else {
      this.choisis.set([...this.choisis(), id]);
    }
  }

  nomsTraitements(maladie: Maladie): string {
    return maladie.treatments.map(t => t.name).join(', ');
  }

  desactiver(maladie: Maladie): void {
    this.sante.desactiverMaladie(maladie.id).subscribe({
      next: () => {
        this.succes('La maladie « ' + maladie.name + ' » est désactivée.');
        this.charger();
      },
      error: (e) => this.echec(e),
    });
  }

  reactiver(maladie: Maladie): void {
    this.sante.modifierMaladie(maladie.id, { ...maladie, active: true }).subscribe({
      next: () => {
        this.succes('La maladie « ' + maladie.name + ' » est de nouveau active.');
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
