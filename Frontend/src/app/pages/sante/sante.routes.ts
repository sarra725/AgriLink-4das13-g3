import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { SessionService } from '../../services/session.service';
import { estAdmin, santeAdminGuard, santeAgriculteurGuard, santeConnecteGuard } from './sante.guards';

/** Les écrans de la partie Santé des cultures. Ils s'affichent dans le cadre SantePageComponent. */
export const santeRoutes: Routes = [
  {
    path: '',
    canActivate: [santeConnecteGuard],
    loadComponent: () => import('./sante.page').then(m => m.SantePageComponent),
    children: [
      // Premier écran : le catalogue pour l'administrateur, le diagnostic pour l'agriculteur
      { path: '', pathMatch: 'full', redirectTo: () => estAdmin(inject(SessionService)) ? 'plantes' : 'nouveau-diagnostic' },
      // Administrateur
      { path: 'plantes', canActivate: [santeAdminGuard], loadComponent: () => import('./admin/plantes.component').then(m => m.PlantesComponent) },
      { path: 'symptomes', canActivate: [santeAdminGuard], loadComponent: () => import('./admin/symptomes.component').then(m => m.SymptomesComponent) },
      { path: 'questionnaires', canActivate: [santeAdminGuard], loadComponent: () => import('./admin/questionnaires.component').then(m => m.QuestionnairesComponent) },
      { path: 'traitements', canActivate: [santeAdminGuard], loadComponent: () => import('./admin/traitements.component').then(m => m.TraitementsComponent) },
      { path: 'maladies', canActivate: [santeAdminGuard], loadComponent: () => import('./admin/maladies.component').then(m => m.MaladiesComponent) },
      { path: 'regles', canActivate: [santeAdminGuard], loadComponent: () => import('./admin/regles.component').then(m => m.ReglesComponent) },
      // Agriculteur
      { path: 'nouveau-diagnostic', canActivate: [santeAgriculteurGuard], loadComponent: () => import('./agriculteur/nouveau-diagnostic.component').then(m => m.NouveauDiagnosticComponent) },
      { path: 'mes-diagnostics', canActivate: [santeAgriculteurGuard], loadComponent: () => import('./agriculteur/mes-diagnostics.component').then(m => m.MesDiagnosticsComponent) },
    ],
  },
];
