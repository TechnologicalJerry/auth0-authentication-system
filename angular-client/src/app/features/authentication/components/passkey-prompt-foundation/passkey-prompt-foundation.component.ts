import { Component, inject } from '@angular/core';
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { AuthenticationFacadeService } from '../../services/authentication-facade.service';

@Component({
  selector: 'app-passkey-prompt-foundation',
  imports: [AppButtonComponent, StatusBadgeComponent],
  template: `
    <div
      class="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="font-semibold text-slate-800 dark:text-slate-200">
          Passkey / WebAuthn Foundation
        </span>
        <app-status-badge [tone]="authFacade.supportsPasskeys ? 'success' : 'neutral'">
          {{ authFacade.supportsPasskeys ? 'WebAuthn Capable' : 'Browser Check Needed' }}
        </app-status-badge>
      </div>
      <p class="mt-1.5 text-slate-600 dark:text-slate-400">
        FIDO2 biometric and security-key prompt structure reserved for Phase 3.
      </p>
      <div class="mt-3">
        <app-button
          variant="outline"
          size="sm"
          [fullWidth]="true"
          (clicked)="authFacade.initiatePasskeyFoundation()"
        >
          Continue with Passkey
        </app-button>
      </div>
    </div>
  `,
})
export class PasskeyPromptFoundationComponent {
  protected readonly authFacade = inject(AuthenticationFacadeService);
}
