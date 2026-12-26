import {
  AfterViewInit, Component, HostListener, OnDestroy, OnInit, ViewEncapsulation, inject,
} from '@angular/core';
import { Router } from '@angular/router';

import { SessionService } from '../../services/session.service';
import { TransportState } from '../services/transport-state.service';
import { AffectationsComponent } from './components/affectations';
import { CommunicationCommandeComponent } from './components/communication-commande';
import { CommunicationLotComponent } from './components/communication-lot';
import { FlotteComponent } from './components/flotte';
import { IncidentsComponent } from './components/incidents';
import { LivraisonsComponent } from './components/livraisons';
import {SiteHeaderComponent} from "../../shared/site-header/site-header.component";

@Component({
  selector: 'app-transport-page',
  standalone: true,
    imports: [
        CommunicationLotComponent, CommunicationCommandeComponent, FlotteComponent, LivraisonsComponent,
        AffectationsComponent, IncidentsComponent, SiteHeaderComponent,
    ],
  providers: [TransportState],
  templateUrl: './transport.page.html',
  styleUrl: './transport.page.css',
  encapsulation: ViewEncapsulation.None, // les styles s'appliquent aussi aux sections
})
export class TransportPageComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly state = inject(TransportState);
  private readonly router = inject(Router);
  readonly session = inject(SessionService);
  private script?: HTMLScriptElement;

  ngOnInit(): void {
    this.state.toutRecharger();
  }

  // main.js anime les parties fixes (menu, plan, horaires, estimation)
  ngAfterViewInit(): void {
    this.script = document.createElement('script');
    this.script.src = '/js/main.js';
    document.body.appendChild(this.script);
  }

  ngOnDestroy(): void {
    this.script?.remove();
  }

  @HostListener('click', ['$event'])
  naviguer(event: MouseEvent): void {
    const lien = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!lien || lien.target === '_blank') return;
    const href = lien.getAttribute('href')!;

    if (href.startsWith('#') && href.length > 1) {
      // lien interne : on défile sans quitter /transport
      event.preventDefault();
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      // garder /transport dans la barre d'adresse
      setTimeout(() => history.replaceState(history.state, '', '/transport' + href));
    } else if (href === '/' || href === '/shop') {
      event.preventDefault();
      void this.router.navigateByUrl(href);
    }
  }
}