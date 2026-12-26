import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { forkJoin, of, switchMap } from 'rxjs';
import { SanteService } from '../../../shared/sante/sante.service';
import { Maladie, Plante, Regle, Symptome, Traitement } from '../../../shared/sante/sante.models';
import { PlantesComponent } from '../../sante/admin/plantes.component';
import { SymptomesComponent } from '../../sante/admin/symptomes.component';
import { QuestionnairesComponent } from '../../sante/admin/questionnaires.component';
import { TraitementsComponent } from '../../sante/admin/traitements.component';
import { MaladiesComponent } from '../../sante/admin/maladies.component';
import { ReglesComponent } from '../../sante/admin/regles.component';

type Onglet = 'overview' | 'plantes' | 'symptomes' | 'questionnaires' | 'traitements' | 'maladies' | 'regles';

/**
 * Section « Crop health » de l'espace admin.
 * Réutilise tels quels les écrans d'administration de la partie Santé (Sarra) et leur service :
 * rien n'est modifié dans le microservice ni dans ses composants.
 */
@Component({
    selector: 'ag-admin-sante',
    standalone: true,
    imports: [PlantesComponent, SymptomesComponent, QuestionnairesComponent, TraitementsComponent, MaladiesComponent, ReglesComponent],
    // Les écrans de Sarra utilisent les classes sa-… de sante.page.css : on charge ce même fichier ici
    styleUrls: ['../../sante/sante.page.css', './admin-sante.component.css'],
    encapsulation: ViewEncapsulation.None,
    template: `
<section class="hs-heading">
  <div><h1>Crop health</h1></div>
  <button type="button" class="hs-btn" (click)="charger()" [disabled]="chargement">{{ chargement ? 'Loading…' : '↻ Refresh' }}</button>
</section>

@if (erreur) { <div class="hs-alert">{{ erreur }}</div> }

<nav class="hs-tabs" aria-label="Crop health sections">
  @for (o of onglets; track o.id) {
    <button type="button" [class.hs-current]="onglet === o.id" (click)="ouvrir(o.id)">{{ o.label }}</button>
  }
</nav>

@if (onglet === 'overview') {
  <div class="hs-kpis">
    @for (c of cartes; track c.id) {
      <button type="button" class="hs-card" (click)="ouvrir(c.id)">
        <small>{{ c.label }}</small><strong>{{ c.actifs }}</strong>
        <span>{{ c.total - c.actifs > 0 ? (c.total - c.actifs) + ' deactivated · ' : '' }}manage →</span>
      </button>
    }
  </div>
  <section class="hs-card hs-panel">
    <h2>How the diagnosis works</h2>
    <ol class="hs-steps">
      <li><strong>Plants</strong> and <strong>symptoms</strong> are the catalogue the farmer sees.</li>
      <li>The <strong>questionnaire</strong> links symptoms to each plant (the questions asked during a diagnosis).</li>
      <li><strong>Diseases</strong> have <strong>treatments</strong>, and <strong>rules</strong> give points to the symptoms of a disease.</li>
      <li>When a farmer runs a diagnosis, the rules score each disease from the symptoms ticked.</li>
    </ol>
    @if (maladiesSansRegle.length) {
      <p class="hs-warning">{{ maladiesSansRegle.length }} active disease(s) without any rule can never be diagnosed:
        {{ nomsMaladiesSansRegle }}. <button type="button" class="hs-link" (click)="ouvrir('regles')">Add rules →</button></p>
    }
  </section>
}

<div class="hs-screen">
  @switch (onglet) {
    @case ('plantes') { <app-sante-plantes /> }
    @case ('symptomes') { <app-sante-symptomes /> }
    @case ('questionnaires') { <app-sante-questionnaires /> }
    @case ('traitements') { <app-sante-traitements /> }
    @case ('maladies') { <app-sante-maladies /> }
    @case ('regles') { <app-sante-regles /> }
  }
</div>
`,
})
export class AdminSanteComponent implements OnInit {
    private readonly sante = inject(SanteService);

    readonly onglets: { id: Onglet; label: string }[] = [
        { id: 'overview', label: 'Overview' },
        { id: 'plantes', label: 'Plants' },
        { id: 'symptomes', label: 'Symptoms' },
        { id: 'questionnaires', label: 'Questionnaires' },
        { id: 'traitements', label: 'Treatments' },
        { id: 'maladies', label: 'Diseases' },
        { id: 'regles', label: 'Rules' },
    ];

    onglet: Onglet = 'overview';
    chargement = false;
    erreur = '';
    plantes: Plante[] = [];
    symptomes: Symptome[] = [];
    traitements: Traitement[] = [];
    maladies: Maladie[] = [];
    regles: Regle[] = [];

    ngOnInit(): void {
        this.charger();
    }

    ouvrir(onglet: Onglet): void {
        this.onglet = onglet;
        if (onglet === 'overview') this.charger();   // les chiffres suivent les modifications faites dans les onglets
    }

    charger(): void {
        this.chargement = true;
        this.erreur = '';
        forkJoin({
            plantes: this.sante.plantes(),
            symptomes: this.sante.symptomes(),
            traitements: this.sante.traitements(),
            maladies: this.sante.maladies(),
        }).pipe(
            switchMap(d => forkJoin({ d: of(d), regles: d.maladies.length ? this.sante.regles(d.maladies) : of([] as Regle[]) })),
        ).subscribe({
            next: ({ d, regles }) => {
                this.plantes = d.plantes;
                this.symptomes = d.symptomes;
                this.traitements = d.traitements;
                this.maladies = d.maladies;
                this.regles = regles;
                this.chargement = false;
            },
            error: (err) => {
                this.chargement = false;
                this.erreur = err?.status === 0 || err?.status === 503
                    ? 'Santé service unavailable (check that health-service is UP in Eureka).'
                    : err?.status === 401 || err?.status === 403 ? 'The Santé service refused the admin token (ADMIN role expected).'
                        : 'Unable to load the Santé catalogue.';
            },
        });
    }

    get cartes(): { id: Onglet; label: string; total: number; actifs: number }[] {
        const actifs = (liste: { active: boolean }[]) => liste.filter(x => x.active).length;
        return [
            { id: 'plantes', label: 'Plants', total: this.plantes.length, actifs: actifs(this.plantes) },
            { id: 'symptomes', label: 'Symptoms', total: this.symptomes.length, actifs: actifs(this.symptomes) },
            { id: 'maladies', label: 'Diseases', total: this.maladies.length, actifs: actifs(this.maladies) },
            { id: 'traitements', label: 'Treatments', total: this.traitements.length, actifs: actifs(this.traitements) },
            { id: 'regles', label: 'Rules', total: this.regles.length, actifs: this.regles.length },
        ];
    }

    get maladiesSansRegle(): Maladie[] {
        return this.maladies.filter(m => m.active && !this.regles.some(r => r.diseaseId === m.id));
    }

    get nomsMaladiesSansRegle(): string {
        return this.maladiesSansRegle.map(m => m.name).join(', ');
    }
}