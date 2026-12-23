// Petites fonctions utilisées par toutes les pages Santé des cultures.
import { HttpErrorResponse } from '@angular/common/http';

/** Lit tous les champs d'un formulaire : { nomDuChamp: valeur }. Un champ vide devient null. */
export function lireFormulaire(formulaire: HTMLFormElement): Record<string, string | null> {
  const valeurs: Record<string, string | null> = {};
  new FormData(formulaire).forEach((valeur, nom) => {
    const texte = String(valeur).trim();
    valeurs[nom] = texte === '' ? null : texte;
  });
  return valeurs;
}

/** Remplit un formulaire avec un objet existant (pour modifier). Les champs et l'objet ont les mêmes noms. */
export function remplirFormulaire(formulaire: HTMLFormElement, objet: object): void {
  formulaire.reset();
  const valeurs = objet as Record<string, unknown>;
  for (const champ of Array.from(formulaire.elements)) {
    const entree = champ as HTMLInputElement;
    if (entree.name && valeurs[entree.name] !== undefined) {
      const valeur = valeurs[entree.name];
      entree.value = valeur === null ? '' : String(valeur);
    }
  }
  formulaire.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/** Transforme une erreur en phrase claire pour l'utilisateur. */
export function messageErreur(erreur: unknown): string {
  if (!(erreur instanceof HttpErrorResponse)) {
    return erreur instanceof Error ? erreur.message : 'Une erreur est survenue.';
  }
  const corps = erreur.error;

  // Erreur de validation : on affiche le message de chaque champ.
  if (corps?.errors) {
    return Object.values(corps.errors).join(' ; ');
  }
  // Erreur envoyée par health-service (404, 409, ...).
  if (corps?.detail) {
    return corps.detail;
  }
  // status 0 : le navigateur n'a pas pu joindre le microservice.
  if (erreur.status === 0) {
    return 'health-service ne répond pas sur http://localhost:8081. Vérifiez qu\'il est démarré.';
  }
  return 'Un service ne répond pas (erreur ' + erreur.status + '). Vérifiez que Eureka, exploitation-service '
    + 'et health-service sont démarrés.';
}

/** 83.33 -> « 83,33 % » */
export function pourcentage(valeur: number): string {
  return valeur.toLocaleString('fr-FR') + ' %';
}

/** Nom français du type de traitement. */
export function nomType(type: string): string {
  switch (type) {
    case 'BIOLOGICAL': return 'Biologique';
    case 'CHEMICAL': return 'Chimique';
    case 'CULTURAL': return 'Cultural';
    case 'MECHANICAL': return 'Mécanique';
    case 'PREVENTIVE': return 'Préventif';
    default: return type;
  }
}
