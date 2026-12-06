import { Component, HostListener, inject } from '@angular/core';
import { ModalService } from '../../../core/services/modal.service';
import { AppButtonComponent } from '../app-button/app-button.component';

@Component({
  selector: 'app-modal-host',
  imports: [AppButtonComponent],
  template: `
    @if (modal.activeState(); as state) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        role="presentation"
        (click)="modal.close(false)"
      >
        <div
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="state.config.id + '-title'"
          [attr.aria-describedby]="state.config.id + '-desc'"
          class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          (click)="$event.stopPropagation()"
        >
          <h3
            [id]="state.config.id + '-title'"
            class="text-base font-bold text-slate-900 dark:text-white"
          >
            {{ state.config.title }}
          </h3>
          <p
            [id]="state.config.id + '-desc'"
            class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400"
          >
            {{ state.config.description }}
          </p>

          <div class="mt-6 flex flex-wrap justify-end gap-2.5">
            <app-button variant="outline" size="sm" (clicked)="modal.close(false)">
              {{ state.config.cancelLabel }}
            </app-button>
            <app-button
              [variant]="state.config.destructive ? 'danger' : 'primary'"
              size="sm"
              (clicked)="modal.close(true)"
            >
              {{ state.config.confirmLabel }}
            </app-button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ModalHostComponent {
  protected readonly modal = inject(ModalService);

  @HostListener('window:keydown.escape')
  protected onEscapePressed(): void {
    if (this.modal.activeState()) {
      this.modal.close(false);
    }
  }
}
