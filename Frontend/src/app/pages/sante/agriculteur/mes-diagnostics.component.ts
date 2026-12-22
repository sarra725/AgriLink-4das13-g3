import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { SanteService } from '../../../shared/sante/sante.service';
import { Diagnostic } from '../../../shared/sante/sante.models';
import { messageErreur, pourcentage } from '../../../shared/sante/sante.outils';
import { ResultatComponent } from './resultat.component';

/** Agriculteur : tous ses diagnostics, du plus récent au plus ancien. Rien n'est recalculé. */
@Component({
  selector: 'app-sante-mes-diagnostics',
  standalone: true,
  imports: [DatePipe, ResultatComponent],
  templateUrl: './mes-diagnostics.component.html',
})
export class MesDiagnosticsComponent implements OnInit {
  private sante = inject(SanteService);
  private router = inject(Router);

  diagnostics = signal<Diagnostic[]>([]);
  ouvert = signal<Diagnostic | null>(null); // le diagnostic affiché en détail
  erreur = signal('');

  ngOnInit(): void {
    this.sante.historique().subscribe({
      next: (liste) => this.diagnostics.set(liste),
      error: (e) => this.erreur.set(messageErreur(e)),
    });
  }

  /** Exemple : « Alternariose 100 %, Mildiou 50 % ». */
  resume(diagnostic: Diagnostic): string {
    if (diagnostic.status === 'IN_PROGRESS') {
      return '';
    }
    if (diagnostic.results.length === 0) {
      return 'Aucune maladie identifiée';
    }
    return diagnostic.results
      .map(r => r.diseaseName + ' ' + pourcentage(r.matchPercentage))
      .join(', ');
  }

  continuer(diagnostic: Diagnostic): void {
    this.sante.diagnosticAContinuer.set(diagnostic);
    this.router.navigateByUrl('/sante/nouveau-diagnostic');
  }
}
