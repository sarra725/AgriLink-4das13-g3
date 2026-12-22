import { Routes } from '@angular/router';

/** Les écrans de la partie Santé des cultures. Ils s'affichent dans le cadre SantePageComponent. */
export const santeRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./sante.page').then(m => m.SantePageComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'nouveau-diagnostic' },
      // Administrateur
      { path: 'plantes', loadComponent: () => import('./admin/plantes.component').then(m => m.PlantesComponent) },
      { path: 'symptomes', loadComponent: () => import('./admin/symptomes.component').then(m => m.SymptomesComponent) },
      { path: 'questionnaires', loadComponent: () => import('./admin/questionnaires.component').then(m => m.QuestionnairesComponent) },
      { path: 'traitements', loadComponent: () => import('./admin/traitements.component').then(m => m.TraitementsComponent) },
      { path: 'maladies', loadComponent: () => import('./admin/maladies.component').then(m => m.MaladiesComponent) },
      { path: 'regles', loadComponent: () => import('./admin/regles.component').then(m => m.ReglesComponent) },
      // Agriculteur
      { path: 'nouveau-diagnostic', loadComponent: () => import('./agriculteur/nouveau-diagnostic.component').then(m => m.NouveauDiagnosticComponent) },
      { path: 'mes-diagnostics', loadComponent: () => import('./agriculteur/mes-diagnostics.component').then(m => m.MesDiagnosticsComponent) },
    ],
  },
];
