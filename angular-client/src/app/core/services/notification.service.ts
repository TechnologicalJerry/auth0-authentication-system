import { Injectable, inject, signal } from '@angular/core';
import type { NotificationSeverity, ToastMessage } from '../models/session.model';
import { PlatformService } from './platform.service';

const MAX_TOASTS = 5;
const DEFAULT_DURATION_MS = 5000;

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly platform = inject(PlatformService);

  private readonly toastsSignal = signal<readonly ToastMessage[]>([]);
  public readonly toasts = this.toastsSignal.asReadonly();

  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  public show(input: {
    severity?: NotificationSeverity;
    title: string;
    message?: string;
    durationMs?: number;
  }): string {
    const severity = input.severity ?? 'info';
    const durationMs = input.durationMs ?? (severity === 'error' ? 7500 : DEFAULT_DURATION_MS);
    const id = this.createId();

    const toast: ToastMessage = {
      id,
      severity,
      title: this.sanitizeCopy(input.title),
      message: input.message ? this.sanitizeCopy(input.message) : undefined,
      durationMs,
    };

    this.toastsSignal.update((current) => [toast, ...current].slice(0, MAX_TOASTS));

    if (this.platform.isBrowser && durationMs > 0) {
      const timer = setTimeout(() => this.dismiss(id), durationMs);
      this.timers.set(id, timer);
    }

    return id;
  }

  public success(title: string, message?: string): string {
    return this.show({ severity: 'success', title, message });
  }

  public error(title: string, message?: string): string {
    return this.show({ severity: 'error', title, message });
  }

  public warning(title: string, message?: string): string {
    return this.show({ severity: 'warning', title, message });
  }

  public info(title: string, message?: string): string {
    return this.show({ severity: 'info', title, message });
  }

  public dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.toastsSignal.update((current) => current.filter((item) => item.id !== id));
  }

  public clear(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.toastsSignal.set([]);
  }

  private createId(): string {
    const win = this.platform.windowRef;
    if (win?.crypto && typeof win.crypto.randomUUID === 'function') {
      return win.crypto.randomUUID();
    }
    return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private sanitizeCopy(value: string): string {
    return value.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]').slice(0, 260);
  }
}
