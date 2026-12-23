import { Component, HostListener, ViewEncapsulation, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SanteService } from '../../shared/sante/sante.service';

/** Cadre de la partie Santé des cultures : en-tête, menu, pied de page. Les écrans s'affichent dans <router-outlet>. */
@Component({
  selector: 'app-sante-page',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sante.page.html',
  styleUrl: './sante.page.css',
  encapsulation: ViewEncapsulation.None, // les classes sa-... servent aussi dans les écrans enfants
})
export class SantePageComponent {
  private sante = inject(SanteService);
  private router = inject(Router);

  agriculteurId = this.sante.agriculteurId;
  defile = signal(false);

  /** On change le numéro de l'agriculteur, puis on recharge l'écran ouvert. */
  changerAgriculteur(champ: HTMLInputElement): void {
    const numero = Number(champ.value);
    if (!numero || numero < 1) {
      champ.value = String(this.agriculteurId());
      return;
    }
    this.agriculteurId.set(numero);
    const ecran = this.router.url;
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => this.router.navigateByUrl(ecran));
  }

  /** Ombre sous l'en-tête quand on descend, comme sur les autres pages. */
  @HostListener('window:scroll')
  auDefilement(): void {
    this.defile.set(window.scrollY > 24);
  }
}
