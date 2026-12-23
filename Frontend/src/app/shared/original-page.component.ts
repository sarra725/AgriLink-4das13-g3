import {
  Component,
  ElementRef,
  Input,
  OnInit,
  HostListener,
  inject
} from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Router } from '@angular/router';

@Component({

  selector: 'app-original-page',

  standalone: true,

  template: ''

})

export class OriginalPageComponent implements OnInit {

  @Input({ required: true })
  page!: string;

  private readonly element =
    inject(ElementRef<HTMLElement>);

  private readonly http =
    inject(HttpClient);

  private readonly router =
    inject(Router);

  // ==================== LOAD ORIGINAL PAGE ====================

  ngOnInit(): void {

    this.http.get(

      `/${this.page}.fragment.html`,

      {
        responseType: 'text'
      }

    ).subscribe({

      next: (html) => {

        this.element.nativeElement.innerHTML = html;

        const script = document.createElement('script');

        script.src = '/js/main.js';

        script.dataset['furrowInit'] = 'true';

        document.body.appendChild(script);

      },

      error: (err) => {

        console.error(
          'Unable to load original page',
          err
        );

      }

    });

  }

  // ==================== ANGULAR NAVIGATION ====================

  @HostListener('click', ['$event'])

  handleNavigation(event: MouseEvent): void {

    if (

      event.defaultPrevented ||

      event.button !== 0 ||

      event.ctrlKey ||

      event.metaKey ||

      event.shiftKey ||

      event.altKey

    ) {

      return;

    }

    const target = event.target;

    if (!(target instanceof Element)) {

      return;

    }

    const link =
      target.closest<HTMLAnchorElement>('a[href]');

    if (!link) {

      return;

    }

    if (

      link.hasAttribute('download') ||

      (link.target && link.target !== '_self')

    ) {

      return;

    }

    const href = link.getAttribute('href');

    if (!href || href.startsWith('#')) {

      return;

    }

    const url = new URL(
      link.href,
      window.location.origin
    );

    // Ignore external links.

    if (url.origin !== window.location.origin) {

      return;

    }

    // Angular routes.

    const routes = [

      '/',

      '/shop',

      '/login',

      '/register',

      '/my-orders',

      '/manage-orders',

      '/payment-methods',

      '/transport',

      '/sante'

    ];

    if (!routes.includes(url.pathname)) {

      return;

    }

    // Prevent full page reload.

    event.preventDefault();

    // Navigate while preserving Angular services.

    void this.router.navigateByUrl(

      url.pathname +

      url.search +

      url.hash

    );

  }

}