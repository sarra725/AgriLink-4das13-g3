import { Routes } from '@angular/router';

export const routes: Routes = [
    { path: '', loadComponent: () => import('./pages/index.page').then(m => m.IndexPageComponent) },

    { path: 'transport', loadComponent: () => import('./pages/transport/transport.page').then(m => m.TransportPageComponent) },

    { path: 'shop', loadComponent: () => import('./pages/FarmShop/shop.page').then(m => m.ShopPageComponent) },
    //{ path: 'visit', loadComponent: () => import('./pages/visit.page').then(m => m.VisitPageComponent) },

    // Commandes (Marché)
    { path: 'my-orders', loadComponent: () => import('./pages/Orders/orders.page').then(m => m.OrdersPageComponent) },
    { path: 'manage-orders', loadComponent: () => import('./pages/Orders/orders.page').then(m => m.OrdersPageComponent) },

    // Santé des cultures
    { path: 'sante', loadChildren: () => import('./pages/sante/sante.routes').then(m => m.santeRoutes) },

    // Gestion des exploitations
    { path: 'exploitation', loadChildren: () => import('./exploitation/exploitation.routes').then(m => m.EXPLOITATION_ROUTES) },

    { path: '**', redirectTo: '' },
];