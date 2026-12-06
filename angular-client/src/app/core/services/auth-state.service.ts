import { Injectable, computed, signal } from '@angular/core';
import type { AuthStateStatus, AuthUserProfile } from '../models/auth.model';
import type { NormalizedAppError } from '../models/api-response.model';

/**
 * Core signal-based authentication state boundary (Phase 1 Foundation).
 *
 * Phase 2 connects this boundary to Auth0 Universal Login, OAuth 2.0 + PKCE,
 * and backend `/api/v1/users/me` profile hydration.
 */
@Injectable({ providedIn: 'root' })
export class AuthStateService {
  private readonly statusSignal = signal<AuthStateStatus>('unauthenticated');
  private readonly userSignal = signal<AuthUserProfile | null>(null);
  private readonly lastErrorSignal = signal<NormalizedAppError | null>(null);
  private readonly enforcementEnabledSignal = signal<boolean>(false);

  public readonly status = this.statusSignal.asReadonly();
  public readonly user = this.userSignal.asReadonly();
  public readonly lastError = this.lastErrorSignal.asReadonly();
  public readonly enforcementEnabled = this.enforcementEnabledSignal.asReadonly();

  public readonly isAuthenticated = computed(() => this.statusSignal() === 'authenticated');
  public readonly isLoading = computed(
    () => this.statusSignal() === 'initializing' || this.statusSignal() === 'authenticating',
  );
  public readonly roles = computed<readonly string[]>(() => this.userSignal()?.roles ?? []);
  public readonly permissions = computed<readonly string[]>(
    () => this.userSignal()?.permissions ?? [],
  );

  public setError(error: NormalizedAppError | null): void {
    this.lastErrorSignal.set(error);
    if (error) {
      this.statusSignal.set('error');
    }
  }

  public clearState(): void {
    this.userSignal.set(null);
    this.lastErrorSignal.set(null);
    this.statusSignal.set('unauthenticated');
  }
}
