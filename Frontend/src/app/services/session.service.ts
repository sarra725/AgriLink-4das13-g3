import {
  Injectable,
  inject,
  signal,
  computed
} from '@angular/core';

import {
  HttpClient,
  HttpBackend,
  HttpParams
} from '@angular/common/http';

import { Router } from '@angular/router';

import { firstValueFrom, timeout } from 'rxjs';

import { Role } from '../enumeration/role';

import {
  User,
  SessionUser,
  UserRequest
} from '../models/user';
import { profilTransporteur } from '../transport/services/profil-transporteur';
import { profilAdmin } from '../pages/Admin/profil-admin';
interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

@Injectable({
  providedIn: 'root'
})
export class SessionService {

  // ==================== CONFIGURATION ====================

  private readonly http =
    new HttpClient(inject(HttpBackend));

  private readonly router = inject(Router);

  private readonly gatewayUrl =
    'http://localhost:8080';

  private readonly keycloakUrl =
    'http://localhost:9090/realms/agrilink/protocol/openid-connect';

  private readonly clientId =
    'agrilink-frontend-demo';

  // Local demonstration only.

  private readonly storageKey =
    'agrilink-demo-refresh-token';

  // ==================== TOKENS ====================

  private accessToken: string | null = null;

  private refreshToken: string | null = null;

  private expiresAt = 0;

  private refreshPromise: Promise<string> | null = null;

  private sessionVersion = 0;

  // ==================== CURRENT USER ====================

  private readonly currentUser =
    signal<SessionUser | null>(null);

  readonly user =
    this.currentUser.asReadonly();

  readonly initializationError =
    signal('');

  readonly role = computed(
    () => this.user()?.role ?? null
  );

  readonly isAuthenticated = computed(
    () => this.user() !== null
  );

  readonly isClient = computed(
    () => this.role() === Role.CLIENT
  );
    readonly isAdmin = computed(
        () => this.role() === Role.ADMIN
    );
  readonly isAgriculteur = computed(
    () => this.role() === Role.AGRICULTEUR
  );


  readonly fullName = computed(() => {

    const user = this.user();

    return user
      ? `${user.prenom} ${user.nom}`
      : '';

  });

  // ==================== INITIALIZATION ====================

  async init(): Promise<void> {

    this.initializationError.set('');

    const version = this.sessionVersion;

    try {

      // Retrieve the saved refresh token.

      const savedRefreshToken =
        sessionStorage.getItem(this.storageKey);

      if (!savedRefreshToken) {

        this.currentUser.set(null);

        return;

      }

      this.refreshToken = savedRefreshToken;

      // Request a new access token from Keycloak.

      await this.refreshAccessToken();

      // Reload the authenticated user's profile.

      await this.loadProfile();

      console.log('AgriLink session restored successfully');

    } catch (error) {

      if (version === this.sessionVersion) {

        this.clearSession();

      }

      this.initializationError.set(
        'Unable to restore your session. Please sign in again.'
      );

      console.warn('Session restoration failed');

    }

  }

  // ==================== LOGIN ====================

  async login(
    email: string,
    password: string
  ): Promise<void> {

    this.clearSession();

    const version = this.sessionVersion;

    this.initializationError.set('');

    const body = new HttpParams()

      .set('grant_type', 'password')

      .set('client_id', this.clientId)

      .set('username', email.trim())

      .set('password', password)

      .set('scope', 'openid');

    try {

      const response = await firstValueFrom(

        this.http.post<TokenResponse>(

          `${this.keycloakUrl}/token`,

          body.toString(),

          {
            headers: {
              'Content-Type':
                'application/x-www-form-urlencoded'
            }
          }

        )

      );

      if (version !== this.sessionVersion) {

        throw new Error('Session changed');

      }

      // Store authentication tokens.

      this.saveTokens(response);

      // Retrieve the user from FarmShop.

      await this.loadProfile();

    } catch (error) {

      if (version === this.sessionVersion) {

        this.clearSession();

      }

      throw error;

    }

  }

  // ==================== SAVE TOKENS ====================

  private saveTokens(response: TokenResponse): void {

    this.accessToken = response.access_token;

    this.refreshToken = response.refresh_token;

    this.expiresAt =
      Date.now() + response.expires_in * 1000;

    // Preserve the refresh token after page reload.
    // For local demonstration only.

    try {

      sessionStorage.setItem(

        this.storageKey,

        response.refresh_token

      );

    } catch {

      console.warn(
        'Unable to persist the demonstration session'
      );

    }

  }

  // ==================== LOAD PROFILE ====================

  async loadProfile(): Promise<void> {

    const version = this.sessionVersion;

    const token = await this.getValidToken();
    // Transporteur : le Marché le refuse, son profil vient du token
    const transporteur = profilTransporteur(token);
    if (transporteur) {
      this.currentUser.set(transporteur);
      return;
    }
      // Administrateur : le Marché ne le connaît pas, son profil vient aussi du token
      const admin = profilAdmin(token);
      if (admin) {
          this.currentUser.set(admin);
          return;
      }
      let profile: SessionUser;
      try {
          // Source principale : le Marché (son id sert au Shop, au panier et aux notifications)
          profile = await firstValueFrom(
              this.http.get<SessionUser>(
                  `${this.gatewayUrl}/marche/api/session/me`,
                  { headers: { Authorization: `Bearer ${token}` } }
              ).pipe(timeout(5000))
          );
      } catch {
          // Marché indisponible : profil de secours lu dans Auth (base PostgreSQL séparée)
          const authUser = await firstValueFrom(
              this.http.get<SessionUser>(
                  `${this.gatewayUrl}/auth/api/auth/myProfile`,
                  { headers: { Authorization: `Bearer ${token}` } }
              ).pipe(timeout(5000))
          );
          profile = { ...authUser, id: 0, authUserId: authUser.id };
      }

    if (version !== this.sessionVersion) {

      throw new Error('Session changed');

    }

    // Only FarmShop roles are authorized.

    if (
      profile.role !== Role.CLIENT &&
      profile.role !== Role.AGRICULTEUR
    ) {

      throw new Error(
        'Invalid Farm Shop role'
      );

    }

    // Set the authenticated user.

    this.currentUser.set(profile);

  }

  // ==================== USER ID ====================

  userId(): number {

    const user = this.user();

    if (!user) {

      throw new Error(
        'No authenticated user'
      );

    }

    return user.id;

  }
  // ==================== AUTH USER ID ====================

authUserId(): number {

  const user = this.user();

  if (!user || !user.authUserId) {

    throw new Error(
      'No authenticated AuthService user ID'
    );

  }

  return user.authUserId;

}

  // ==================== REGISTER ====================

  register(request: UserRequest) {

    return this.http.post<User>(

      `${this.gatewayUrl}/auth/api/auth/register`,

      request

    );

  }

  // ==================== VALID TOKEN ====================

  async getValidToken(): Promise<string> {

    const token = this.accessToken;

    if (!token) {

      throw new Error(
        'No authenticated session'
      );

    }

    // Use the current token if it is still valid.

    if (Date.now() < this.expiresAt - 30000) {

      return token;

    }

    // Prevent multiple simultaneous refresh requests.

    if (!this.refreshPromise) {

      this.refreshPromise =
        this.refreshAccessToken();

    }

    const pendingRefresh = this.refreshPromise;

    try {

      return await pendingRefresh;

    } finally {

      if (this.refreshPromise === pendingRefresh) {

        this.refreshPromise = null;

      }

    }

  }

  // ==================== REFRESH TOKEN ====================

  private async refreshAccessToken(): Promise<string> {

    const version = this.sessionVersion;

    const refreshToken = this.refreshToken;

    if (!refreshToken) {

      this.clearSession();

      throw new Error(
        'Session expired'
      );

    }

    const body = new HttpParams()

      .set('grant_type', 'refresh_token')

      .set('client_id', this.clientId)

      .set('refresh_token', refreshToken);

    try {

      const response = await firstValueFrom(

        this.http.post<TokenResponse>(

          `${this.keycloakUrl}/token`,

          body.toString(),

          {
            headers: {
              'Content-Type':
                'application/x-www-form-urlencoded'
            }
          }

        )

      );

      if (version !== this.sessionVersion) {

        throw new Error('Session changed');

      }

      // Save the new access and refresh tokens.

      this.saveTokens(response);

      return response.access_token;

    } catch (error) {

      if (version === this.sessionVersion) {

        this.clearSession();

      }

      throw error;

    }

  }

  // ==================== CLEAR SESSION ====================

  clearSession(): void {

    this.sessionVersion++;

    this.currentUser.set(null);

    this.accessToken = null;

    this.refreshToken = null;

    this.refreshPromise = null;

    this.expiresAt = 0;

    // Remove the saved refresh token.

    try {

      sessionStorage.removeItem(this.storageKey);

    } catch {

      console.warn(
        'Unable to remove the persisted session'
      );

    }

  }

  // ==================== LOGOUT ====================

  async logout(): Promise<void> {

    const refreshToken = this.refreshToken;

    // Remove the Angular session immediately.

    this.clearSession();

    try {

      if (refreshToken) {

        const body = new HttpParams()

          .set('client_id', this.clientId)

          .set('refresh_token', refreshToken);

        // Terminate the Keycloak session.

        await firstValueFrom(

          this.http.post(

            `${this.keycloakUrl}/logout`,

            body.toString(),

            {
              headers: {
                'Content-Type':
                  'application/x-www-form-urlencoded'
              },

              responseType: 'text'
            }

          )

        );

      }

    } catch {

      this.initializationError.set(

        'Signed out locally. Remote logout could not be completed.'

      );

    } finally {

      await this.router.navigate(['/login']);

    }

  }

}