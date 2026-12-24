import { inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { SessionService } from './app/services/session.service';
import { authInterceptor } from './app/interceptors/auth.interceptor';

bootstrapApplication(AppComponent, {
    providers: [
        // Rafraîchit l'affichage après chaque appel HTTP (sinon les listes ne s'affichent qu'après un clic)
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideRouter(routes),
        provideHttpClient(withInterceptors([authInterceptor])),
        // Restaure la session (token) au démarrage
        provideAppInitializer(() => inject(SessionService).init()),
    ],
}).catch(error => console.error(error));