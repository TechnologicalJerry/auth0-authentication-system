import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { sanitizeReturnUrl } from '../../../../core/config/auth0.config';
import { APP_ROUTES } from '../../../../core/config/routes.constants';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { FormFieldComponent } from '../../../../shared/components/form-field/form-field.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { getControlErrorMessage, hasControlError } from '../../../../shared/utils/form-errors.util';
import { OAuthProviderButtonsComponent } from '../../components/oauth-provider-buttons/oauth-provider-buttons.component';
import { AuthenticationFacadeService } from '../../services/authentication-facade.service';

@Component({
  selector: 'app-register-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AppButtonComponent,
    FormFieldComponent,
    StatusBadgeComponent,
    OAuthProviderButtonsComponent,
  ],
  template: `
    <div class="space-y-5">
      <div>
        <app-status-badge tone="primary">Auth0 Universal Signup</app-status-badge>
        <h2 class="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Create your account
        </h2>
        <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Registration delegates securely to Auth0 Universal Login with <code class="font-mono text-xs">screen_hint=signup</code>
          and triggers JIT user provisioning on backend API sync.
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

      <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate class="space-y-4">
        <app-form-field
          fieldId="reg-email"
          label="Work or personal email (optional hint)"
          [errorMessage]="getEmailError()"
        >
          <input
            id="reg-email"
            type="email"
            formControlName="email"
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
          Create Account with Auth0
        </app-button>
      </form>

      <app-oauth-provider-buttons />

      <p class="pt-1 text-center text-xs text-slate-600 dark:text-slate-400">
        Already have an account?
        <a
          [routerLink]="routes.AUTH_LOGIN"
          class="font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          Sign in
        </a>
      </p>
    </div>
  `,
})
export class RegisterPageComponent implements OnInit {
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
    this.authFacade.initiateUniversalSignup(this.returnUrl(), email || undefined);
  }
}
