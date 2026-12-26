import {

  Component,

  inject,

  signal

} from '@angular/core';

import { CommonModule } from '@angular/common';

import {

  ReactiveFormsModule,

  FormBuilder,

  Validators,

  AbstractControl

} from '@angular/forms';

import {

  ActivatedRoute,

  Router,

  RouterLink

} from '@angular/router';

import { Role } from '../../enumeration/role';

import { UserRequest } from '../../models/user';

import {

  SessionService

} from '../../services/session.service';
import { HttpErrorResponse } from '@angular/common/http';
import { estTransporteur } from '../../transport/services/profil-transporteur';
@Component({

  selector: 'app-auth-page',

  standalone: true,

  imports: [

    CommonModule,

    ReactiveFormsModule,

    RouterLink

  ],

  templateUrl: './auth.page.html',

  styleUrls: ['./auth.page.css']

})

export class AuthPageComponent {

  // ==================== SERVICES ====================

  private readonly fb =
    inject(FormBuilder).nonNullable;

  private readonly route =
    inject(ActivatedRoute);

  readonly session =
    inject(SessionService);

    private readonly router = inject(Router);

  // ==================== CONFIGURATION ====================

  readonly Role = Role;

  readonly isRegister =

    this.route.snapshot.data['mode'] === 'register';

  // ==================== SIGNALS ====================

  readonly showPassword = signal(false);

  readonly showConfirmPassword = signal(false);

  readonly errorMessage = signal('');

  readonly successMessage = signal('');

  readonly registerSuccess = signal(false);

  readonly submittingRegistration = signal(false);

  readonly submittingLogin = signal(false);

  // ==================== LOGIN FORM ====================

readonly loginForm = this.fb.group({

  email: [

    '',

    [
      Validators.required,
      Validators.email
    ]

  ],

  password: [

    '',

    Validators.required

  ]

});

  // ==================== REGISTER FORM ====================

  readonly registerForm = this.fb.group({

    prenom: [

      '',

      Validators.required

    ],

    nom: [

      '',

      Validators.required

    ],

    email: [

      '',

      [

        Validators.required,

        Validators.email

      ]

    ],

    telephone: [

      '',

      [

        Validators.required,

        Validators.pattern(/^[0-9+()\s-]{8,20}$/)

      ]

    ],

    adresse: [

      '',

      Validators.required

    ],

    entreprise: [''],

    password: [

      '',

      [

        Validators.required,

        Validators.minLength(12),

        Validators.maxLength(128)

      ]

    ],

    confirmPassword: [

      '',

      Validators.required

    ],

    role: this.fb.control<

      Role.CLIENT | Role.AGRICULTEUR | Role.TRANSPORTEUR

    >(Role.CLIENT)

  });

  // ==================== ROLE SWITCH ====================

  isFarmerRegistration(): boolean {

    return this.registerForm.controls.role.value ===

      Role.AGRICULTEUR;

  }

  toggleRegisterRole(): void {

    const nextRole = this.isFarmerRegistration()

      ? Role.CLIENT

      : Role.AGRICULTEUR;

    this.registerForm.controls.role.setValue(nextRole);

    if (nextRole === Role.CLIENT) {

      this.registerForm.controls.entreprise.setValue('');

    }

    this.errorMessage.set('');

    this.successMessage.set('');

  }
  // AJOUT TRANSPORT : inscription du transporteur
  isTransporterRegistration(): boolean {
    return this.registerForm.controls.role.value === Role.TRANSPORTEUR;
  }

  toggleTransporterRole(): void {
    const nextRole = this.isTransporterRegistration()
      ? Role.CLIENT
      : Role.TRANSPORTEUR;

    this.registerForm.controls.role.setValue(nextRole);
    this.registerForm.controls.entreprise.setValue('');
    this.errorMessage.set('');
    this.successMessage.set('');
  }
  // ==================== PASSWORD ====================

  togglePassword(): void {

    this.showPassword.update(value => !value);

  }

  toggleConfirmPassword(): void {

    this.showConfirmPassword.update(value => !value);

  }

  // ==================== FORM VALIDATION ====================

  isInvalid(control: AbstractControl): boolean {

    return control.invalid && control.touched;

  }

  passwordsMismatch(): boolean {

    return (

      this.registerForm.controls.password.value !==

      this.registerForm.controls.confirmPassword.value

    );

  }

  // ==================== LOGIN ====================

// ==================== LOGIN ====================

async login(): Promise<void> {

  if (this.submittingLogin()) {

    return;

  }

  this.errorMessage.set('');

  this.successMessage.set('');

  this.loginForm.markAllAsTouched();

  if (this.loginForm.invalid) {

    this.errorMessage.set(

      'Please enter a valid email and password.'

    );

    return;

  }

  const form = this.loginForm.getRawValue();

  this.submittingLogin.set(true);

  try {

    await this.session.login(

      form.email,

      form.password

    );

    this.loginForm.controls.password.reset();

    this.successMessage.set(

      'Welcome back to AgriLink!'

    );
      // Administrateur : espace d'administration (sauf retour vers une page demandée)
      if (this.session.isAdmin() && !this.route.snapshot.queryParamMap.get('returnUrl')) {
          await this.router.navigateByUrl('/admin');
          return;
      }
          // AJOUT TRANSPORT : le transporteur va sur sa page
    if (estTransporteur(this.session.user()) && !this.route.snapshot.queryParamMap.get('returnUrl')) {
        await this.router.navigateByUrl('/transport');
        return;
      }
      // Retour à la page demandée avant la connexion (ex. /exploitation), sinon la boutique
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
      await this.router.navigateByUrl(returnUrl?.startsWith('/') ? returnUrl : '/shop');


      
  } catch (error) {

    if (error instanceof HttpErrorResponse) {

      if (
        error.error?.error === 'invalid_grant'
      ) {

        this.errorMessage.set(

          'Invalid email or password.'

        );

      } else if (error.status === 401) {

        this.errorMessage.set(

          'Authentication or API authorization failed.'

        );

      } else if (error.status === 403) {

        this.errorMessage.set(

          'You do not have permission to access Farm Shop.'

        );

      } else if (error.status === 409) {

        this.errorMessage.set(

          'Your existing Farm Shop account must be linked.'

        );

      } else if (error.status === 0) {

        this.errorMessage.set(

          'Unable to reach the authentication service.'

        );

      } else {

        this.errorMessage.set(

          'Unable to sign in. Please try again.'

        );

      }

    } else {

      this.errorMessage.set(

        'Unable to initialize your AgriLink account.'

      );

    }

  } finally {

    this.submittingLogin.set(false);

  }

}
  // ==================== REGISTRATION ====================

  register(): void {

    if (this.submittingRegistration()) {

      return;

    }

    this.errorMessage.set('');

    this.successMessage.set('');

    this.registerSuccess.set(false);

    this.registerForm.markAllAsTouched();

    if (this.registerForm.invalid) {

      this.errorMessage.set(

        'Please complete all required fields correctly.'

      );

      return;

    }

    if (this.passwordsMismatch()) {

      this.errorMessage.set(

        'Passwords do not match.'

      );

      return;

    }

    const form = this.registerForm.getRawValue();

    const request: UserRequest = {

      nom: form.nom,

      prenom: form.prenom,

      email: form.email,

      password: form.password,

      telephone: form.telephone,

      adresse: form.adresse,

      role: form.role,

      entreprise: form.role === Role.AGRICULTEUR

        ? form.entreprise

        : '',

      imageUrl: ''

    };

    this.submittingRegistration.set(true);

    console.log('Registration request:', {
  ...request,
  password: '[HIDDEN]'
});

    this.session.register(request).subscribe({
      

      next: () => {

        this.submittingRegistration.set(false);

        this.registerSuccess.set(true);

        this.registerForm.controls.password.reset();

        this.registerForm.controls.confirmPassword.reset();

        this.successMessage.set(

          'Your AgriLink account has been created successfully. ' +

          'You can now sign in.'

        );

      },

      error: error => {

        this.submittingRegistration.set(false);

        this.errorMessage.set(

          typeof error.error?.message === 'string'

            ? error.error.message

            : 'Registration failed. Please try again.'

        );

        console.error('Registration failed', error);

      }

    });

  }

}