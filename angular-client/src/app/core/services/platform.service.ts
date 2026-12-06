import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

/**
 * SSR-safe platform abstraction preventing browser-only API crashes
 * during Angular SSR / Prerender execution.
 */
@Injectable({ providedIn: 'root' })
export class PlatformService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly doc = inject(DOCUMENT);

  public readonly isBrowser = isPlatformBrowser(this.platformId);
  public readonly isServer = !this.isBrowser;

  public get document(): Document {
    return this.doc;
  }

  public get windowRef(): Window | null {
    return this.isBrowser ? (this.doc.defaultView ?? window) : null;
  }

  public supportsWebAuthn(): boolean {
    const win = this.windowRef;
    return Boolean(win && 'PublicKeyCredential' in win);
  }

  public prefersDarkColorScheme(): boolean {
    const win = this.windowRef;
    return Boolean(win?.matchMedia?.('(prefers-color-scheme: dark)').matches);
  }

  public getStorageItem(key: string): string | null {
    const win = this.windowRef;
    if (!win) return null;
    try {
      return win.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  public setStorageItem(key: string, value: string): void {
    const win = this.windowRef;
    if (!win) return;
    try {
      win.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  public removeStorageItem(key: string): void {
    const win = this.windowRef;
    if (!win) return;
    try {
      win.localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }
}
