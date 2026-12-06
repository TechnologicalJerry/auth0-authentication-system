import { Component, input, output } from '@angular/core';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'app-state-feedback',
  imports: [AppButtonComponent],
  template: `
    <div
      [attr.role]="kind() === 'error' ? 'alert' : 'status'"
      class="rounded-2xl border p-6 text-center shadow-xs"
      [class]="
        kind() === 'error'
          ? 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30'
          : 'border-dashed border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
      "
    >
      <div
        class="mx-auto flex h-11 w-11 items-center justify-center rounded-xl"
        [class]="
          kind() === 'error'
            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
        "
      >
        <span class="text-lg font-bold" aria-hidden="true">
          {{ kind() === 'error' ? '!' : '∅' }}
        </span>
      </div>

      <h3 class="mt-3 text-base font-semibold text-slate-900 dark:text-white">{{ title() }}</h3>
      <p class="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
        {{ description() }}
      </p>

      @if (actionLabel()) {
        <div class="mt-4 flex justify-center">
          <app-button
            [variant]="kind() === 'error' ? 'danger' : 'outline'"
            size="sm"
            (clicked)="actionTriggered.emit()"
          >
            {{ actionLabel() }}
          </app-button>
        </div>
      }
    </div>
  `,
})
export class StateFeedbackComponent {
  public readonly kind = input<'empty' | 'error'>('empty');
  public readonly title = input.required<string>();
  public readonly description = input.required<string>();
  public readonly actionLabel = input<string | null>(null);

  public readonly actionTriggered = output<void>();
}
