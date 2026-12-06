import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  template: `
    <div
      role="status"
      aria-live="polite"
      class="inline-flex items-center justify-center gap-2.5 text-slate-600 dark:text-slate-400"
    >
      <span
        aria-hidden="true"
        class="animate-spin rounded-full border-2 border-blue-600 border-t-transparent dark:border-blue-400"
        [class.h-4]="size() === 'sm'"
        [class.w-4]="size() === 'sm'"
        [class.h-6]="size() === 'md'"
        [class.w-6]="size() === 'md'"
        [class.h-9]="size() === 'lg'"
        [class.w-9]="size() === 'lg'"
      ></span>
      @if (label()) {
        <span class="text-sm font-medium">{{ label() }}</span>
      } @else {
        <span class="sr-only">Loading...</span>
      }
    </div>
  `,
})
export class LoadingSpinnerComponent {
  public readonly size = input<'sm' | 'md' | 'lg'>('md');
  public readonly label = input<string | null>(null);
}
