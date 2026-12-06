import { Component, input } from '@angular/core';

@Component({
  selector: 'app-form-field',
  template: `
    <div class="space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <label
          [attr.for]="fieldId()"
          class="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {{ label() }}
          @if (required()) {
            <span class="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
          }
        </label>
        @if (hint()) {
          <span class="text-xs text-slate-500 dark:text-slate-400">{{ hint() }}</span>
        }
      </div>

      <ng-content />

      @if (errorMessage()) {
        <p role="alert" class="text-xs font-medium text-rose-600 dark:text-rose-400">
          {{ errorMessage() }}
        </p>
      }
    </div>
  `,
})
export class FormFieldComponent {
  public readonly fieldId = input.required<string>();
  public readonly label = input.required<string>();
  public readonly required = input<boolean>(false);
  public readonly hint = input<string | null>(null);
  public readonly errorMessage = input<string | null>(null);
}
