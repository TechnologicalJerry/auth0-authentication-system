import { Component } from '@angular/core';
import type { MfaFactorType } from '../../../../core/models/auth.model';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-mfa-foundation-card',
  imports: [StatusBadgeComponent],
  template: `
    <div
      class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-semibold text-slate-900 dark:text-white">
          MFA Architecture Foundation
        </h3>
        <app-status-badge tone="primary">Phase 3 Target</app-status-badge>
      </div>
      <p class="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
        Prepared Auth0 factor contracts awaiting Phase 3 challenge & enrollment implementation:
      </p>
      <div class="mt-3 flex flex-wrap gap-1.5">
        @for (factor of supportedFactors; track factor) {
          <code
            class="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-slate-800 dark:bg-slate-800 dark:text-slate-200"
          >
            {{ factor }}
          </code>
        }
      </div>
    </div>
  `,
})
export class MfaFoundationCardComponent {
  protected readonly supportedFactors: readonly MfaFactorType[] = [
    'totp',
    'push',
    'sms',
    'email',
    'webauthn',
  ];
}
