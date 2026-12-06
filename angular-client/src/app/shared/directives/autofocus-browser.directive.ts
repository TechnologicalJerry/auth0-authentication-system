import { Directive, ElementRef, afterNextRender, booleanAttribute, inject, input } from '@angular/core';

/**
 * SSR-safe autofocus directive scheduling focus strictly in the browser via afterNextRender.
 */
@Directive({
  selector: '[appAutofocusBrowser]',
})
export class AutofocusBrowserDirective {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  public readonly appAutofocusBrowser = input<boolean, unknown>(true, {
    transform: booleanAttribute,
  });

  constructor() {
    afterNextRender(() => {
      if (this.appAutofocusBrowser()) {
        this.elementRef.nativeElement.focus({ preventScroll: true });
      }
    });
  }
}
