import { Injectable, signal } from '@angular/core';
import type { ModalConfig } from '../models/session.model';

interface ActiveModalState {
  readonly config: ModalConfig;
  readonly resolve: (confirmed: boolean) => void;
}

/**
 * Signal-driven confirmation & alert modal foundation.
 */
@Injectable({ providedIn: 'root' })
export class ModalService {
  private readonly activeStateSignal = signal<ActiveModalState | null>(null);
  public readonly activeState = this.activeStateSignal.asReadonly();

  public confirm(options: Omit<ModalConfig, 'id'> & { id?: string }): Promise<boolean> {
    const existing = this.activeStateSignal();
    if (existing) {
      existing.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      this.activeStateSignal.set({
        config: {
          id: options.id ?? `modal-${Date.now()}`,
          title: options.title,
          description: options.description,
          confirmLabel: options.confirmLabel,
          cancelLabel: options.cancelLabel,
          destructive: options.destructive ?? false,
        },
        resolve,
      });
    });
  }

  public close(confirmed = false): void {
    const current = this.activeStateSignal();
    if (!current) return;
    this.activeStateSignal.set(null);
    current.resolve(confirmed);
  }
}
