import { Component, inject } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  template: `
    <div
      aria-live="polite"
      aria-relevant="additions removals"
      class="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
    >
      @for (toast of notifications.toasts(); track toast.id) {
        <div
          [attr.role]="toast.severity === 'error' || toast.severity === 'warning' ? 'alert' : 'status'"
          class="pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 shadow-lg ring-1 ring-slate-900/5 dark:bg-slate-900 dark:ring-white/5"
          [class]="
            toast.severity === 'success'
              ? 'border-emerald-200 text-emerald-950 dark:border-emerald-900/70 dark:text-emerald-100'
              : toast.severity === 'error'
                ? 'border-rose-200 text-rose-950 dark:border-rose-900/70 dark:text-rose-100'
                : toast.severity === 'warning'
                  ? 'border-amber-200 text-amber-950 dark:border-amber-900/70 dark:text-amber-100'
                  : 'border-blue-200 text-slate-900 dark:border-blue-900/70 dark:text-slate-100'
          "
        >
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold">{{ toast.title }}</p>
            @if (toast.message) {
              <p class="mt-0.5 text-xs leading-relaxed opacity-85">{{ toast.message }}</p>
            }
          </div>
          <button
            type="button"
            (click)="notifications.dismiss(toast.id)"
            aria-label="Dismiss notification"
            class="rounded-md px-1.5 py-0.5 text-xs font-semibold opacity-60 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly notifications = inject(NotificationService);
}
