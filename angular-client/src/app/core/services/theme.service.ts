import { Injectable, computed, inject, signal } from '@angular/core';
import { PlatformService } from './platform.service';

export type ThemePreference = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'auth0_angular_theme_preference';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly platform = inject(PlatformService);

  private readonly preferenceSignal = signal<ThemePreference>('system');
  public readonly preference = this.preferenceSignal.asReadonly();

  public readonly resolvedTheme = computed<'light' | 'dark'>(() => {
    const pref = this.preferenceSignal();
    if (pref === 'system') {
      return this.platform.prefersDarkColorScheme() ? 'dark' : 'light';
    }
    return pref;
  });

  public initializeTheme(): void {
    if (!this.platform.isBrowser) return;

    const stored = this.platform.getStorageItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      this.preferenceSignal.set(stored);
    }
    this.syncDocumentClass();
  }

  public setTheme(next: ThemePreference): void {
    this.preferenceSignal.set(next);
    if (next === 'system') {
      this.platform.removeStorageItem(THEME_STORAGE_KEY);
    } else {
      this.platform.setStorageItem(THEME_STORAGE_KEY, next);
    }
    this.syncDocumentClass();
  }

  public toggleTheme(): void {
    const next: ThemePreference = this.resolvedTheme() === 'dark' ? 'light' : 'dark';
    this.setTheme(next);
  }

  private syncDocumentClass(): void {
    if (!this.platform.isBrowser) return;
    this.platform.document.documentElement.classList.toggle(
      'dark',
      this.resolvedTheme() === 'dark',
    );
  }
}
