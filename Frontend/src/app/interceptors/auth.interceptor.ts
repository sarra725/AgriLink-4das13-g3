import { inject } from '@angular/core';

import {
  HttpInterceptorFn,
  HttpErrorResponse
} from '@angular/common/http';

import { Router } from '@angular/router';

import {

  from,

  switchMap,

  catchError,

  throwError

} from 'rxjs';

import {
  SessionService
} from '../services/session.service';

export const authInterceptor: HttpInterceptorFn = (

  request,

  next

) => {

  const session = inject(SessionService);

  const router = inject(Router);

  const url = new URL(

    request.url,

    window.location.origin

  );

  const protectedApi =

    url.origin === 'http://localhost:8080' &&

    (

      url.pathname.startsWith('/marche/api/') ||

      url.pathname.startsWith('/auth/api/') ||

      url.pathname.startsWith('/exploitation/api/') ||

      url.pathname.startsWith('/transport/') ||

      url.pathname.startsWith('/health/api/')


    );

  const publicRegistration =

    request.method === 'POST' &&

    url.pathname === '/auth/api/auth/register';

  if (!protectedApi || publicRegistration) {

    return next(request);

  }

  if (!session.isAuthenticated()) {

    void router.navigate(['/login']);

    return throwError(() =>

      new HttpErrorResponse({

        status: 401,

        statusText: 'Authentication required',

        url: request.url

      })

    );

  }

  return from(session.getValidToken()).pipe(

    catchError(error => {

      session.clearSession();

      void router.navigate(['/login']);

      return throwError(() => error);

    }),

    switchMap(token => {

      const authenticatedRequest = request.clone({

        setHeaders: {

          Authorization: `Bearer ${token}`

        }

      });

      return next(authenticatedRequest);

    }),

    catchError(error => {

      if (
        error instanceof HttpErrorResponse &&
        error.status === 401
      ) {

        session.clearSession();

        void router.navigate(['/login']);

      }

      return throwError(() => error);

    })

  );

};