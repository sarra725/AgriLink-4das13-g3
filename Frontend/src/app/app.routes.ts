import { Routes } from '@angular/router';
import { authGuard, clientGuard, farmerGuard } from './guards/auth.guard';
import { exploitationGuard } from './exploitation/shared/exploitation.guard';
import { adminGuard } from './pages/Admin/admin.guard';
import { transportGuard } from './transport/shared/transport.guard';

export const routes: Routes = [
    { path: '', loadComponent: () => import('./pages/index.page').then(m => m.IndexPageComponent) },

// AJOUT TRANSPORT : page réservée au transporteur
    { path: 'transport', canActivate: [transportGuard],
        loadChildren: () => import('./transport/transport.routes').then(m => m.TRANSPORT_ROUTES) },
        
    { path: 'shop', canActivate: [authGuard],
        loadComponent: () => import('./pages/FarmShop/shop.page').then(m => m.ShopPageComponent) },
    //{ path: 'visit', loadComponent: () => import('./pages/visit.page').then(m => m.VisitPageComponent) },

    // ==================== AUTHENTIFICATION ====================
    { path: 'login', data: { mode: 'login' },
        loadComponent: () => import('./pages/Auth/auth.page').then(m => m.AuthPageComponent) },
    { path: 'register', data: { mode: 'register' },
        loadComponent: () => import('./pages/Auth/auth.page').then(m => m.AuthPageComponent) },

    // ==================== COMMANDES (Marché) ====================
    { path: 'my-orders', canActivate: [clientGuard],
        loadComponent: () => import('./pages/Orders/orders.page').then(m => m.OrdersPageComponent) },
    { path: 'manage-orders', canActivate: [farmerGuard],
        loadComponent: () => import('./pages/Orders/orders.page').then(m => m.OrdersPageComponent) },
    { path: 'payment-methods', canActivate: [clientGuard],
        loadComponent: () => import('./pages/PaymentMethods/payment-methods.page').then(m => m.PaymentMethodsPageComponent) },

    // Santé des cultures
    { path: 'sante', loadChildren: () => import('./pages/sante/sante.routes').then(m => m.santeRoutes) },

    // Community (Publications / Blog)
    { path: 'community', canActivate: [authGuard], loadComponent: () => import('./pages/community/community.page').then(m => m.CommunityPageComponent) },

    // Gestion des exploitations
    { path: 'exploitation', canActivate: [exploitationGuard],
        loadChildren: () => import('./exploitation/exploitation.routes').then(m => m.EXPLOITATION_ROUTES) },
        // ==================== ADMIN DASHBOARD ====================

    {
        path: 'admin',
        canActivate: [adminGuard],
        loadComponent: () =>
            import('./pages/Admin/admin.page')
                .then(m => m.AdminPageComponent)
    },

    { path: '**', redirectTo: '' },
];