import { Component } from '@angular/core';
import { StateFeedbackComponent } from '../../../shared/components/state-feedback/state-feedback.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-sessions-overview-page',
  imports: [StateFeedbackComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div
        class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <app-status-badge tone="neutral">Sessions Feature Foundation</app-status-badge>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Session Management Boundary
        </h1>
        <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Architectural slot for active session inspection, device metadata, and session revocation controls.
        </p>
      </div>

      <app-state-feedback
        kind="empty"
        title="No Active Sessions Tracked in Phase 1"
        description="Backend session integration and token lifecycle telemetry are scheduled for later implementation phases."
      />
    </div>
  `,
})
export class SessionsOverviewPageComponent {}
