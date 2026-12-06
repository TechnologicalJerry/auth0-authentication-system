import { Component, inject } from '@angular/core';
import type { OAuthProviderType } from '../../../../core/models/auth.model';
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { AuthenticationFacadeService } from '../../services/authentication-facade.service';

interface OAuthButtonConfig {
  readonly id: OAuthProviderType;
  readonly label: string;
}

@Component({
  selector: 'app-oauth-provider-buttons',
  imports: [AppButtonComponent],
  template: `
    <div class="space-y-2.5">
      <div class="relative py-2 text-center text-xs text-slate-500 dark:text-slate-400">
        <span class="bg-white px-2 dark:bg-slate-900">Federated OAuth Foundations</span>
        <div class="absolute inset-x-0 top-1/2 -z-10 border-t border-slate-200 dark:border-slate-800"></div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        @for (provider of providers; track provider.id) {
          <app-button
            variant="outline"
            size="sm"
            [fullWidth]="true"
            (clicked)="authFacade.initiateOAuthFoundation(provider.id)"
          >
            {{ provider.label }}
          </app-button>
        }
      </div>
    </div>
  `,
})
export class OAuthProviderButtonsComponent {
  protected readonly authFacade = inject(AuthenticationFacadeService);

  protected readonly providers: readonly OAuthButtonConfig[] = [
    { id: 'google', label: 'Google' },
    { id: 'github', label: 'GitHub' },
    { id: 'microsoft', label: 'Microsoft' },
    { id: 'apple', label: 'Apple' },
  ];
}
