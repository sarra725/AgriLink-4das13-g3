import { Component } from '@angular/core';
import { OriginalPageComponent } from '../shared/original-page.component';
import { SiteHeaderComponent } from '../shared/site-header/site-header.component';

@Component({
    selector: 'app-index-page',
    standalone: true,
    imports: [SiteHeaderComponent, OriginalPageComponent],
    template: '<app-site-header /><app-original-page page="index" />',
})
export class IndexPageComponent {}