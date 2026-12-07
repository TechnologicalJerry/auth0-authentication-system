import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_ROUTES } from '../../../../core/config/routes.constants';
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { AuthenticationFacadeService } from '../../services/authentication-facade.service';

@Component({
  selector: 'app-reset-password-page',
  imports: [RouterLink, AppButtonComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-5">
      <div>
        <app-status-badge tone="primary">Hosted Auth0 Password Reset</app-status-badge>
        <h2 class="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Complete Reset via Auth0
        </h2>
        <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Auth0 password reset tickets are verified and completed securely on Auth0's hosted
          Universal Login reset page (<code class="font-mono text-xs">/lo/reset</code>). Frontend
          SPAs do not collect or submit reset ticket passwords directly.
        </p>
      </div>

      <div class="space-y-2.5">
        <app-button
          variant="primary"
          [fullWidth]="true"
          (clicked)="authFacade.initiateUniversalLogin()"
        >
          Sign In with Auth0 Universal Login
        </app-button>

        <div class="flex items-center justify-between pt-2 text-xs">
          <a
            [routerLink]="routes.AUTH_FORGOT_PASSWORD"
            class="font-medium text-blue-600 hover:underline"
          >
            Request another reset email
          </a>
          <a [routerLink]="routes.AUTH_LOGIN" class="text-slate-500 hover:underline">
            Return to sign in
          </a>
        </div>
      </div>
    </div>
  `,
})
export class ResetPasswordPageComponent {
  protected readonly authFacade = inject(AuthenticationFacadeService);
  protected readonly routes = APP_ROUTES;
}
