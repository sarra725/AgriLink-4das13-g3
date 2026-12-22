import { Component, Input } from '@angular/core';
import { Diagnostic } from '../../../shared/sante/sante.models';
import { nomType, pourcentage } from '../../../shared/sante/sante.outils';

/** Affiche les maladies trouvées par un diagnostic. Utilisé après le diagnostic et dans l'historique. */
@Component({
  selector: 'app-sante-resultat',
  standalone: true,
  templateUrl: './resultat.component.html',
})
export class ResultatComponent {
  @Input({ required: true }) diagnostic!: Diagnostic;
  nomType = nomType;
  pourcentage = pourcentage;

  /** L'explication sans sa première ligne : le nom et le pourcentage sont déjà affichés au-dessus. */
  symptomes(explication: string): string {
    return explication.split('\n').slice(1).join('\n');
  }

  /** La ligne « Prévention : ... » de la recommandation, si elle existe. */
  prevention(recommandation: string): string {
    const debut = 'Prévention : ';
    const position = recommandation.indexOf(debut);
    return position === -1 ? '' : recommandation.substring(position + debut.length);
  }
}
