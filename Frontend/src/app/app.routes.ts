import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/index.page').then(m => m.IndexPageComponent) },

  { path: 'transport', loadComponent: () => import('./pages/transport/transport.page').then(m => m.TransportPageComponent) },

  { path: 'shop', loadComponent: () => import('./pages/FarmShop/shop.page').then(m => m.ShopPageComponent) },
  //{ path: 'visit', loadComponent: () => import('./pages/visit.page').then(m => m.VisitPageComponent) },

  // Santé des cultures
  { path: 'sante', loadChildren: () => import('./pages/sante/sante.routes').then(m => m.santeRoutes) },

  { path: '**', redirectTo: '' },
];
