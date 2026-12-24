import { Routes } from '@angular/router';

export const TRANSPORT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/transport.page').then(m => m.TransportPageComponent),
  },
];