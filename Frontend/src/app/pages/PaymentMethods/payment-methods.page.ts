import {

  Component,

  OnInit,

  DestroyRef,

  inject,

  signal

} from '@angular/core';

import { CommonModule } from '@angular/common';

import {

  Router,

  RouterLink,

  ActivatedRoute

} from '@angular/router';

import {

  ReactiveFormsModule,

  FormBuilder,

  Validators

} from '@angular/forms';

import {

  takeUntilDestroyed

} from '@angular/core/rxjs-interop';

import { finalize } from 'rxjs';

import {

  CarteBancaireRequest,

  CarteBancaireResponse

} from '../../models/carte-bancaire';

import {

  TypeCarte

} from '../../enumeration/type-carte';

import {

  CarteBancaireService

} from '../../services/carte-bancaire.service';

import {

  SessionService

} from '../../services/session.service';
import {SiteHeaderComponent} from "../../shared/site-header/site-header.component";

@Component({

  selector: 'app-payment-methods',

  standalone: true,

    imports: [

        CommonModule,

        ReactiveFormsModule,

        RouterLink,
        SiteHeaderComponent

    ],

  templateUrl: './payment-methods.page.html',

  styleUrls: ['./payment-methods.page.css']

})

export class PaymentMethodsPageComponent implements OnInit {

  // ==================== SERVICES ====================

  readonly session = inject(SessionService);

  private readonly carteService =

    inject(CarteBancaireService);

  private readonly router = inject(Router);

  private readonly route = inject(ActivatedRoute);

  private readonly destroyRef = inject(DestroyRef);

  private readonly fb =

    inject(FormBuilder).nonNullable;

  // ==================== CONFIGURATION ====================

  readonly TypeCarte = TypeCarte;

  readonly cardTypes = Object.values(TypeCarte);

  // ==================== SIGNALS ====================

  readonly cards = signal<CarteBancaireResponse[]>([]);

  readonly loading = signal(true);

  readonly saving = signal(false);

  readonly formOpen = signal(false);

  readonly errorMessage = signal('');

  readonly successMessage = signal('');

  // ==================== RETURN TO ORDER ====================

  readonly orderId = Number(

    this.route.snapshot.queryParamMap.get('orderId')

  );

  readonly returnQueryParams =

    Number.isSafeInteger(this.orderId) && this.orderId > 0

      ? { orderId: this.orderId }

      : {};

  // ==================== CARD FORM ====================

  readonly cardForm = this.fb.group({

    derniersQuatreChiffres: [

      '',

      [

        Validators.required,

        Validators.pattern(/^[0-9]{4}$/)

      ]

    ],

    expiration: [

      '',

      Validators.required

    ],

    type: this.fb.control<TypeCarte>(

      TypeCarte.VISA

    )

  });

  // ==================== MINIMUM MONTH ====================

  readonly minMonth = this.getCurrentMonth();

  private getCurrentMonth(): string {

    const today = new Date();

    return `${today.getFullYear()}-` +

      `${String(today.getMonth() + 1).padStart(2, '0')}`;

  }

  // ==================== INITIALIZATION ====================

  ngOnInit(): void {

    if (!this.session.isClient()) {

      void this.router.navigate(['/shop']);

      return;

    }

    this.loadCards();

  }

  // ==================== LOAD CARDS ====================

  loadCards(): void {

    if (!this.session.isClient()) {
      return;
    }

    this.loading.set(true);

    this.errorMessage.set('');

    const clientId = this.session.userId();

    this.carteService

      .getCartesByClient(clientId)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.loading.set(false))

      )

      .subscribe({

        next: cards => {

          this.cards.set(

            cards.filter(

              card => card.clientId === clientId

            )

          );

        },

        error: error => {

          console.error('Unable to load cards:', error);

          this.errorMessage.set(

            'Unable to load your payment cards.'

          );

        }

      });

  }

  // ==================== OPEN FORM ====================

  openForm(): void {

    if (!this.session.isClient()) {
      return;
    }

    this.cardForm.reset({

      derniersQuatreChiffres: '',

      expiration: '',

      type: TypeCarte.VISA

    });

    this.errorMessage.set('');

    this.successMessage.set('');

    this.formOpen.set(true);

  }

  // ==================== CLOSE FORM ====================

  closeForm(): void {

    if (this.saving()) {
      return;
    }

    this.formOpen.set(false);

    this.cardForm.reset();

    this.errorMessage.set('');

  }

  // ==================== EXPIRATION DATE ====================

  private getExpirationDate(

    value: string

  ): string | null {

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {

      return null;

    }

    if (value < this.getCurrentMonth()) {

      return null;

    }

    const [year, month] = value.split('-').map(Number);

    const lastDay = new Date(

      year,

      month,

      0

    ).getDate();

    return `${value}-${String(lastDay).padStart(2, '0')}`;

  }

  // ==================== SAVE CARD ====================

  saveCard(): void {

    if (

      !this.session.isClient() ||

      this.saving() ||

      this.loading()

    ) {

      return;

    }

    this.cardForm.markAllAsTouched();

    this.errorMessage.set('');

    this.successMessage.set('');

    if (this.cardForm.invalid) {

      this.errorMessage.set(

        'Please complete all required fields correctly.'

      );

      return;

    }

    const form = this.cardForm.getRawValue();

    const expirationDate =

      this.getExpirationDate(form.expiration);

    if (!expirationDate) {

      this.errorMessage.set(

        'Please select a valid expiration date.'

      );

      return;

    }

    const request: CarteBancaireRequest = {

      clientId: this.session.userId(),

      derniersQuatreChiffres:

        form.derniersQuatreChiffres,

      expirationDate: expirationDate,

      type: form.type

    };

    this.saving.set(true);

    this.carteService

      .ajouterCarte(request)

      .pipe(

        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.saving.set(false))

      )

      .subscribe({

        next: card => {

          this.cards.update(cards => [

            ...cards,

            card

          ]);

          this.formOpen.set(false);

          this.cardForm.reset();

          this.successMessage.set(

            'Your payment card has been added successfully.'

          );

        },

        error: error => {

          this.errorMessage.set(

            error.error?.message ||

            'Unable to add the payment card. Please try again.'

          );

        }

      });

  }

}