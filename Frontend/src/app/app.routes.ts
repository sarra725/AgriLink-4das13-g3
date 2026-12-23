import { Routes } from '@angular/router';
import { authGuard, clientGuard, farmerGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/index.page').then(m => m.IndexPageComponent) },

  { path: 'transport', loadComponent: () => import('./pages/transport/transport.page').then(m => m.TransportPageComponent) },

 {
  path: 'shop',

  canActivate: [authGuard],

  loadComponent: () =>
    import('./pages/FarmShop/shop.page')
      .then(m => m.ShopPageComponent)
},
  //{ path: 'visit', loadComponent: () => import('./pages/visit.page').then(m => m.VisitPageComponent) },
  // ==================== AUTHENTICATION ====================

{
  path: 'login',

  loadComponent: () =>

    import('./pages/Auth/auth.page')

      .then(m => m.AuthPageComponent),

  data: {

    mode: 'login'

  }
},

{
  path: 'register',

  loadComponent: () =>

    import('./pages/Auth/auth.page')

      .then(m => m.AuthPageComponent),

  data: {

    mode: 'register'

  }
},
  
  {
  path: 'my-orders',

  canActivate: [clientGuard],

  loadComponent: () =>
    import('./pages/Orders/orders.page')
      .then(m => m.OrdersPageComponent)
},

{
  path: 'manage-orders',

  canActivate: [farmerGuard],

  loadComponent: () =>
    import('./pages/Orders/orders.page')
      .then(m => m.OrdersPageComponent)
}
,
  // Santé des cultures
  { path: 'sante', loadChildren: () => import('./pages/sante/sante.routes').then(m => m.santeRoutes) },

  // Community (Publications / Blog)
  { path: 'community', loadComponent: () => import('./pages/community/community.page').then(m => m.CommunityPageComponent) },
  
{
  path: 'payment-methods', canActivate: [clientGuard],

  loadComponent: () =>

    import('./pages/PaymentMethods/payment-methods.page')

      .then(m => m.PaymentMethodsPageComponent)
},
  { path: '**', redirectTo: '' },
  
];
