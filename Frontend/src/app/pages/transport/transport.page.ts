import { Component } from '@angular/core';
import { OriginalPageComponent } from '../../shared/original-page.component';

@Component({
  selector: 'app-transport-page',
  standalone: true,
  imports: [OriginalPageComponent],
  template: '<app-original-page page="transport" />',
})
export class TransportPageComponent {}