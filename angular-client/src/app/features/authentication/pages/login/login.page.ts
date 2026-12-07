import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { sanitizeReturnUrl } from '../../../../core/config/auth0.config';
import { APP_ROUTES } from '../../../../core/config/routes.constants';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { FormFieldComponent } from '../../../../shared/components/form-field/form-field.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { AutofocusBrowserDirective } from '../../../../shared/directives/autofocus-browser.directive';
import { getControlErrorMessage, hasControlError } from '../../../../shared/utils/form-errors.util';
import { OAuthProviderButtonsComponent } from '../../components/oauth-provider-buttons/oauth-provider-buttons.component';
import { AuthenticationFacadeService } from '../../services/authentication-facade.service';

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AppButtonComponent,
    FormFieldComponent,
    StatusBadgeComponent,
    AutofocusBrowserDirective,
    OAuthProviderButtonsComponent,
  ],
  template: `
    <div class="space-y-5">
      <div>
        <app-status-badge tone="primary">Auth0 Universal Login · PKCE</app-status-badge>
        <h2 class="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Sign in to your account
        </h2>
        <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Authenticate securely through Auth0 Universal Login. Credentials are verified strictly by
          Auth0 without exposing passwords to application servers.
        </p>
      </div>

      @if (authState.configValidation.warnings.length > 0) {
        <div
          role="status"
          class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {{ authState.configValidation.warnings[0] }}
        </div>
      }

      @if (authState.lastError(); as authError) {
        <div
          role="alert"
          class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {{ authError.message }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate class="space-y-4">
        <app-form-field
          fieldId="login-email"
          label="Email hint (optional)"
          hint="Pre-fills Auth0 login"
          [errorMessage]="getEmailError()"
        >
          <input
            id="login-email"
            type="email"
            formControlName="email"
            appAutofocusBrowser
            autocomplete="email"
            placeholder="alex@company.com"
            class="form-input-base"
            [class.form-input-invalid]="isEmailInvalid()"
          />
        </app-form-field>

        <app-button
          type="submit"
          variant="primary"
          [fullWidth]="true"
          [loading]="authState.isLoading()"
        >
          Continue with Auth0 Universal Login
        </app-button>
      </form>

      <div class="flex items-center justify-between text-xs">
        <a
          [routerLink]="routes.AUTH_FORGOT_PASSWORD"
          class="font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          Forgot password?
        </a>
        <a
          [routerLink]="routes.AUTH_VERIFY_EMAIL"
          class="text-slate-500 hover:underline dark:text-slate-400"
        >
          Email verification status
        </a>
      </div>

      <app-oauth-provider-buttons />

      <p class="pt-1 text-center text-xs text-slate-600 dark:text-slate-400">
        Need an account?
        <a
          [routerLink]="routes.AUTH_REGISTER"
          class="font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          Create one via Auth0
        </a>
      </p>
    </div>
  `,
})
export class LoginPageComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  protected readonly authState = inject(AuthStateService);
  private readonly authFacade = inject(AuthenticationFacadeService);
  protected readonly routes = APP_ROUTES;

  private readonly returnUrl = signal<string>(APP_ROUTES.DASHBOARD);

  protected readonly form = this.fb.group({
    email: ['', [Validators.email]],
  });

  public ngOnInit(): void {
    const requested = this.route.snapshot.queryParamMap.get('returnUrl');
    this.returnUrl.set(sanitizeReturnUrl(requested, APP_ROUTES.DASHBOARD));
  }

  protected getEmailError(): string | null {
    return getControlErrorMessage(this.form.controls.email, 'Email');
  }

  protected isEmailInvalid(): boolean {
    return hasControlError(this.form.controls.email);
  }

  protected onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const email = this.form.controls.email.value.trim();
    this.authFacade.initiateUniversalLogin(this.returnUrl(), email || undefined);
  }
}
