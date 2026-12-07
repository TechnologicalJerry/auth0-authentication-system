import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService, type IdToken, type User } from '@auth0/auth0-angular';
import { catchError, of, tap, throwError } from 'rxjs';
import { APP_ENVIRONMENT } from '../config/app.config.tokens';
import { sanitizeReturnUrl, validateAuth0Environment } from '../config/auth0.config';
import type { NormalizedAppError } from '../models/api-response.model';
import type { AuthStateStatus, AuthUserProfile } from '../models/auth.model';
import { ApiClientService } from './api-client.service';
import { NotificationService } from './notification.service';
import { PlatformService } from './platform.service';

export interface LoginRedirectOptions {
  readonly returnUrl?: string;
  readonly loginHint?: string;
  readonly screenHint?: 'signup';
  readonly connection?: string;
}

function mapAuth0UserToProfile(user: User, backendUser: AuthUserProfile | null): AuthUserProfile {
  return {
    id: backendUser?.id ?? user.sub ?? '',
    auth0UserId: backendUser?.auth0UserId ?? user.sub ?? '',
    email: backendUser?.email ?? user.email ?? '',
    emailVerified: backendUser?.emailVerified ?? Boolean(user.email_verified),
    firstName: backendUser?.firstName ?? user.given_name ?? null,
    lastName: backendUser?.lastName ?? user.family_name ?? null,
    displayName:
      backendUser?.displayName ?? user.name ?? user.nickname ?? user.email ?? 'Authenticated User',
    profilePicture: backendUser?.profilePicture ?? user.picture ?? null,
    roles: backendUser?.roles ?? [],
    permissions: backendUser?.permissions ?? [],
    isActive: backendUser?.isActive ?? true,
    isBlocked: backendUser?.isBlocked ?? false,
    lastLoginAt: backendUser?.lastLoginAt ?? null,
  };
}

/**
 * Centralized authentication service wrapping @auth0/auth0-angular SDK observables
 * into SSR-safe Angular signals and backend profile hydration.
 */
@Injectable({ providedIn: 'root' })
export class AuthStateService {
  private readonly env = inject(APP_ENVIRONMENT);
  private readonly platform = inject(PlatformService);
  private readonly apiClient = inject(ApiClientService);
  private readonly http = inject(HttpClient);
  private readonly notifications = inject(NotificationService);
  private readonly auth0 = inject(AuthService, { optional: true });

  public readonly configValidation = validateAuth0Environment(this.env);

  private readonly sdkLoadingSignal = signal<boolean>(this.platform.isBrowser && Boolean(this.auth0));
  private readonly sdkResolvedSignal = signal<boolean>(!this.platform.isBrowser || !this.auth0);
  private readonly sdkAuthenticatedSignal = signal<boolean>(false);
  private readonly auth0UserSignal = signal<User | null>(null);
  private readonly idTokenClaimsSignal = signal<IdToken | null>(null);
  private readonly backendUserSignal = signal<AuthUserProfile | null>(null);
  private readonly backendSyncingSignal = signal<boolean>(false);
  private readonly backendSyncErrorSignal = signal<string | null>(null);
  private readonly lastErrorSignal = signal<NormalizedAppError | null>(null);

  public readonly isLoading = computed(
    () => this.sdkLoadingSignal() || !this.sdkResolvedSignal(),
  );
  public readonly isReady = computed(
    () => !this.sdkLoadingSignal() && this.sdkResolvedSignal(),
  );
  public readonly isAuthenticated = this.sdkAuthenticatedSignal.asReadonly();
  public readonly idTokenClaims = this.idTokenClaimsSignal.asReadonly();
  public readonly backendSyncing = this.backendSyncingSignal.asReadonly();
  public readonly backendSyncError = this.backendSyncErrorSignal.asReadonly();
  public readonly lastError = this.lastErrorSignal.asReadonly();

  public readonly status = computed<AuthStateStatus>(() => {
    if (this.isLoading()) return 'initializing';
    if (this.lastErrorSignal()) return 'error';
    return this.sdkAuthenticatedSignal() ? 'authenticated' : 'unauthenticated';
  });

  public readonly user = computed<AuthUserProfile | null>(() => {
    const auth0User = this.auth0UserSignal();
    const backendUser = this.backendUserSignal();
    if (!auth0User) return backendUser;
    return mapAuth0UserToProfile(auth0User, backendUser);
  });

  public readonly roles = computed<readonly string[]>(() => this.user()?.roles ?? []);
  public readonly permissions = computed<readonly string[]>(() => this.user()?.permissions ?? []);

  constructor() {
    if (!this.platform.isBrowser || !this.auth0) {
      return;
    }

    this.auth0.isLoading$.pipe(takeUntilDestroyed()).subscribe((loading) => {
      this.sdkLoadingSignal.set(loading);
    });

    this.auth0.isAuthenticated$.pipe(takeUntilDestroyed()).subscribe((authenticated) => {
      this.sdkAuthenticatedSignal.set(authenticated);
      this.sdkResolvedSignal.set(true);
      if (!authenticated) {
        this.auth0UserSignal.set(null);
        this.idTokenClaimsSignal.set(null);
        this.backendUserSignal.set(null);
        this.backendSyncErrorSignal.set(null);
      }
    });

    this.auth0.user$.pipe(takeUntilDestroyed()).subscribe((user) => {
      const previousSub = this.auth0UserSignal()?.sub ?? null;
      const nextSub = user?.sub ?? null;
      this.auth0UserSignal.set(user ?? null);

      if (nextSub && nextSub !== previousSub) {
        this.lastErrorSignal.set(null);
        this.syncBackendProfile();
      }
    });

    this.auth0.idTokenClaims$.pipe(takeUntilDestroyed()).subscribe((claims) => {
      this.idTokenClaimsSignal.set(claims ?? null);
    });

    this.auth0.error$.pipe(takeUntilDestroyed()).subscribe((sdkError) => {
      const normalized: NormalizedAppError = {
        statusCode: 401,
        code: 'AUTH0_ERROR',
        message: sdkError?.message || 'Auth0 authentication failed.',
        timestamp: new Date().toISOString(),
        retryable: true,
      };
      this.sdkResolvedSignal.set(true);
      this.sdkLoadingSignal.set(false);
      this.lastErrorSignal.set(normalized);
      this.notifications.error('Authentication Error', normalized.message);
    });
  }

  public loginWithRedirect(options: LoginRedirectOptions = {}): void {
    if (!this.platform.isBrowser || !this.auth0) {
      this.notifications.warning('Browser Required', 'Auth0 login executes in the browser.');
      return;
    }

    if (!this.configValidation.isStructurallyValid) {
      this.notifications.error('Invalid Auth0 Config', this.configValidation.errors.join(' '));
      return;
    }

    this.lastErrorSignal.set(null);
    const target = sanitizeReturnUrl(options.returnUrl);

    this.auth0
      .loginWithRedirect({
        appState: { target },
        authorizationParams: {
          ...(options.loginHint ? { login_hint: options.loginHint } : {}),
          ...(options.screenHint ? { screen_hint: options.screenHint } : {}),
          ...(options.connection ? { connection: options.connection } : {}),
        },
      })
      .subscribe({
        error: (err: unknown) => {
          this.handleActionFailure('Login redirect failed', err);
        },
      });
  }

  public signupWithRedirect(options: Omit<LoginRedirectOptions, 'screenHint'> = {}): void {
    this.loginWithRedirect({
      ...options,
      screenHint: 'signup',
    });
  }

  public logout(): void {
    if (!this.platform.isBrowser || !this.auth0) {
      return;
    }

    this.backendUserSignal.set(null);
    this.lastErrorSignal.set(null);

    this.auth0
      .logout({
        logoutParams: {
          returnTo: this.env.auth0.logoutUri,
        },
      })
      .subscribe({
        error: (err: unknown) => {
          this.handleActionFailure('Logout failed', err);
        },
      });
  }

  public syncBackendProfile(): void {
    if (!this.platform.isBrowser || !this.sdkAuthenticatedSignal()) {
      return;
    }

    this.backendSyncingSignal.set(true);
    this.backendSyncErrorSignal.set(null);

    this.apiClient
      .get<AuthUserProfile>('/users/me')
      .pipe(
        tap((response) => {
          this.backendUserSignal.set(response.data);
          this.backendSyncingSignal.set(false);
        }),
        catchError((err: unknown) => {
          const message =
            err && typeof err === 'object' && 'message' in err
              ? String((err as { message?: unknown }).message)
              : 'Backend profile sync unavailable.';
          this.backendSyncErrorSignal.set(message);
          this.backendSyncingSignal.set(false);
          return of(null);
        }),
      )
      .subscribe();
  }

  public refreshSessionClaims() {
    if (!this.platform.isBrowser || !this.auth0) {
      return of(null);
    }

    return this.auth0
      .getAccessTokenSilently({
        cacheMode: 'off',
        authorizationParams: {
          audience: this.env.auth0.audience || undefined,
          scope: this.env.auth0.scope,
        },
      })
      .pipe(
        tap(() => {
          this.syncBackendProfile();
        }),
        catchError((err: unknown) => {
          this.handleActionFailure('Unable to refresh Auth0 session claims', err);
          return throwError(() => err);
        }),
      );
  }

  public requestPasswordReset(email: string) {
    if (!this.env.auth0.dbConnection) {
      return throwError(
        () =>
          new Error(
            'Database connection name (auth0.dbConnection) is not configured for password reset.',
          ),
      );
    }

    const endpoint = `https://${this.env.auth0.domain}/dbconnections/change_password`;
    return this.http.post(
      endpoint,
      {
        client_id: this.env.auth0.clientId,
        email: email.trim(),
        connection: this.env.auth0.dbConnection,
      },
      { responseType: 'text' },
    );
  }

  public resendVerificationEmail() {
    return this.apiClient.post<{ sent?: boolean; message?: string }>(
      '/auth/verify-email/resend',
      {},
    );
  }

  public clearError(): void {
    this.lastErrorSignal.set(null);
  }

  private handleActionFailure(title: string, err: unknown): void {
    const message =
      err instanceof Error
        ? err.message
        : err && typeof err === 'object' && 'message' in err
          ? String((err as { message?: unknown }).message)
          : 'Unexpected authentication error.';
    const normalized: NormalizedAppError = {
      statusCode: 401,
      code: 'AUTH_ACTION_FAILED',
      message,
      timestamp: new Date().toISOString(),
      retryable: true,
    };
    this.lastErrorSignal.set(normalized);
    this.notifications.error(title, message);
  }
}
