import {
  Injectable,
  signal,
  computed
} from '@angular/core';

import { Role } from '../enumeration/role';

type DemoRole = Role.CLIENT | Role.AGRICULTEUR;

interface DemoUser {
  id: number;
  nom: string;
  prenom: string;
  role: DemoRole;
}

@Injectable({
  providedIn: 'root'
})
export class SessionService {

  private readonly client: DemoUser = {
    id: 3,
    nom: 'Ben Salem',
    prenom: 'Amine',
    role: Role.CLIENT
  };

  private readonly agriculteur: DemoUser = {
    id: 1,
    nom: 'Ben Ali',
    prenom: 'Ahmed',
    role: Role.AGRICULTEUR
  };

  private readonly currentUser = signal<DemoUser>(
    localStorage.getItem('agrilink-role') === Role.AGRICULTEUR
      ? this.agriculteur
      : this.client
  );

  readonly user = this.currentUser.asReadonly();

  readonly role = computed(() => this.user().role);

  readonly userId = computed(() => this.user().id);

  readonly isClient = computed(
    () => this.role() === Role.CLIENT
  );

  readonly isAgriculteur = computed(
    () => this.role() === Role.AGRICULTEUR
  );

  switchRole(role: DemoRole): void {

    this.currentUser.set(
      role === Role.CLIENT
        ? this.client
        : this.agriculteur
    );

    localStorage.setItem('agrilink-role', role);
  }
}