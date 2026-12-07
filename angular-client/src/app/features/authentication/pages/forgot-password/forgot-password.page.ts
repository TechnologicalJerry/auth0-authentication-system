import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { APP_ROUTES } from '../../../../core/config/routes.constants';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { FormFieldComponent } from '../../../../shared/components/form-field/form-field.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { getControlErrorMessage, hasControlError } from '../../../../shared/utils/form-errors.util';
import { AuthenticationFacadeService } from '../../services/authentication-facade.service';

@Component({
  selector: 'app-forgot-password-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AppButtonComponent,
    FormFieldComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="space-y-5">
      <div>
        <app-status-badge tone="warning">Auth0 Password Recovery</app-status-badge>
        <h2 class="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Forgot your password?
        </h2>
        <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Requests Auth0's <code class="font-mono text-xs">/dbconnections/change_password</code>
          email reset flow for configured Database Connection accounts.
        </p>
      </div>

      @if (submittedMessage(); as successMsg) {
        <div
          role="status"
          class="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {{ successMsg }}
        </div>
      }

      @if (errorMessage(); as errMsg) {
        <div
          role="alert"
          class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {{ errMsg }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate class="space-y-4">
        <app-form-field
          fieldId="forgot-email"
          label="Account email"
          [required]="true"
          [errorMessage]="getEmailError()"
        >
          <input
            id="forgot-email"
            type="email"
            formControlName="email"
            autocomplete="email"
            placeholder="alex@company.com"
            class="form-input-base"
            [class.form-input-invalid]="isEmailInvalid()"
          />
        </app-form-field>

        <app-button type="submit" variant="primary" [fullWidth]="true" [loading]="submitting()">
          Send Auth0 Password Reset Email
        </app-button>
      </form>

      <div class="flex items-center justify-between text-xs">
        <a [routerLink]="routes.AUTH_LOGIN" class="font-medium text-blue-600 hover:underline">
          ← Back to sign in
        </a>
        <a [routerLink]="routes.AUTH_RESET_PASSWORD" class="text-slate-500 hover:underline">
          Hosted reset info →
        </a>
      </div>
    </div>
  `,
})
export class ForgotPasswordPageComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authFacade = inject(AuthenticationFacadeService);
  protected readonly authState = inject(AuthStateService);
  private readonly notifications = inject(NotificationService);
  protected readonly routes = APP_ROUTES;

  protected readonly submitting = signal(false);
  protected readonly submittedMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected getEmailError(): string | null {
    return getControlErrorMessage(this.form.controls.email, 'Account email');
  }

  protected isEmailInvalid(): boolean {
    return hasControlError(this.form.controls.email);
  }

  protected onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const email = this.form.controls.email.value.trim();
    this.submitting.set(true);
    this.submittedMessage.set(null);
    this.errorMessage.set(null);

    this.authFacade.requestPasswordReset(email).subscribe({
      next: (responseText) => {
        this.submitting.set(false);
        const msg =
          responseText && responseText.trim()
            ? responseText.trim()
            : `If an Auth0 database account exists for ${email}, a reset link has been dispatched.`;
        this.submittedMessage.set(msg);
        this.notifications.success('Reset Email Requested', msg);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        const message =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message?: unknown }).message)
            : 'Unable to contact Auth0 change_password endpoint. Verify tenant domain and database connection name.';
        this.errorMessage.set(message);
      },
    });
  }
}
