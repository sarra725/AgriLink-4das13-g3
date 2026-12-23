import {

  inject,

  provideAppInitializer

} from '@angular/core';

import {

  bootstrapApplication

} from '@angular/platform-browser';

import {

  provideRouter

} from '@angular/router';

import {

  provideHttpClient,

  withInterceptors

} from '@angular/common/http';

import { AppComponent } from './app/app.component';

import { routes } from './app/app.routes';

import {

  SessionService

} from './app/services/session.service';

import {

  authInterceptor

} from './app/interceptors/auth.interceptor';

bootstrapApplication(AppComponent, {

  providers: [

    provideRouter(routes),

    provideHttpClient(

      withInterceptors([

        authInterceptor

      ])

    ),

    provideAppInitializer(() => {

      const session = inject(SessionService);

      return session.init();

    })

  ]

}).catch(error => console.error(error));