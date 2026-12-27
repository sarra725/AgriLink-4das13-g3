import { HttpClient } from '@angular/common/http';
import { Component, Input, inject } from '@angular/core';
import { map, of, switchMap } from 'rxjs';

const API = 'http://localhost:8080/transport';

/** Code de réception : affiché au CLIENT seulement, dans « My orders ». */
@Component({
  selector: 'app-code-livraison',
  standalone: true,
  template: `
    <button type="button" class="orders-outline-btn" (click)="voirCode()">Show delivery code</button>
    @if (code) { <p>Your code: <strong>{{ code }}</strong>. Give it to the driver only when you receive your order.</p> }
    @if (message) { <p>{{ message }}</p> }
  `,
  styles: [`
    button { border: 1px solid #1f4a33; background: transparent; color: #1f4a33; border-radius: 999px; padding: 8px 16px; font: inherit; font-weight: 600; cursor: pointer; }
    p { margin: 8px 0 0; }
    strong { font-size: 1.2em; letter-spacing: 2px; }
  `],
})
export class CodeLivraisonComponent {
  @Input({ required: true }) idCommande!: number;
  private readonly http = inject(HttpClient);
  code = '';
  message = '';

  voirCode(): void {
    this.code = '';
    this.message = '';
    // 1) trouver la livraison de cette commande, 2) lire son code
    this.http.get<{ id: string; idCommande: number }[]>(`${API}/livraisons`).pipe(
      map(liste => liste.find(l => l.idCommande === this.idCommande)),
      switchMap(l => l
        ? this.http.get<{ codeConfirmation?: string; code?: string }>(`${API}/livraisons/${l.id}/code`)
        : of(null)),
    ).subscribe({
      next: r => {
        if (!r) { this.message = 'The delivery is not created yet.'; return; }
        this.code = r.codeConfirmation ?? r.code ?? '';
      },
      error: () => this.message = 'Unable to read the code. Please try again later.',
    });
  }
}