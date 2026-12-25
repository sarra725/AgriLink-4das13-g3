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
    return erreur instanceof Error ? erreur.message : 'An error occurred.';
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
  // 401 : pas de token, ou token expiré.
  if (erreur.status === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  // 403 : connecté, mais le rôle ne permet pas cette action.
  if (erreur.status === 403) {
    return 'Your role does not allow this action.';
  }
  // Pas de réponse : la Gateway (port 8080) n'est pas démarrée.
  if (erreur.status === 0) {
    return 'The Gateway is not responding on http://localhost:8080. Check that it is running.';
  }
  // 503 sans détail : la Gateway ne trouve pas health-service dans Eureka.
  if (erreur.status === 503) {
    return 'health-service is not registered in Eureka. Start it and wait 30 seconds.';
  }
  return 'A service is not responding (error ' + erreur.status + '). Check that Eureka, the Gateway, '
    + 'exploitation-service and health-service are running.';
}

/** 83.33 -> « 83.33 % » */
export function pourcentage(valeur: number): string {
  return valeur.toLocaleString('en-US') + ' %';
}

/** Nom français du type de traitement. */
export function nomType(type: string): string {
  switch (type) {
    case 'BIOLOGICAL': return 'Biological';
    case 'CHEMICAL': return 'Chemical';
    case 'CULTURAL': return 'Cultural';
    case 'MECHANICAL': return 'Mechanical';
    case 'PREVENTIVE': return 'Preventive';
    default: return type;
  }
}
