import { Component, HostListener, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { estAdmin } from './sante.guards';
import {SiteHeaderComponent} from "../../shared/site-header/site-header.component";

/** Cadre de la partie Santé des cultures : en-tête, menu, pied de page. Les écrans s'affichent dans <router-outlet>. */
@Component({
  selector: 'app-sante-page',
  standalone: true,
    imports: [RouterOutlet, RouterLink, RouterLinkActive, SiteHeaderComponent],
  templateUrl: './sante.page.html',
  styleUrl: './sante.page.css',
  encapsulation: ViewEncapsulation.None, // les classes sa-... servent aussi dans les écrans enfants
})
export class SantePageComponent {
  readonly session = inject(SessionService);

  readonly admin = computed(() => estAdmin(this.session));
  readonly agriculteur = this.session.isAgriculteur;
  defile = signal(false);

  /** Vide la session, ferme la session Keycloak, puis va sur /login (comme les autres pages). */
  deconnexion(): void {
    void this.session.logout();
  }

  /** Ombre sous l'en-tête quand on descend, comme sur les autres pages. */
  @HostListener('window:scroll')
  auDefilement(): void {
    this.defile.set(window.scrollY > 24);
  }
}
