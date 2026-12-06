import type { AbstractControl } from '@angular/forms';

/**
 * Extracts user-friendly validation errors from Angular Reactive Form controls cleanly.
 */
export function getControlErrorMessage(
  control: AbstractControl | null | undefined,
  fieldLabel: string,
): string | null {
  if (!control || !control.invalid || !(control.touched || control.dirty)) {
    return null;
  }

  const errors = control.errors;
  if (!errors) return null;

  if (errors['required']) {
    return `${fieldLabel} is required.`;
  }
  if (errors['email']) {
    return 'Enter a valid email address.';
  }
  const minLengthError = errors['minlength'] as { requiredLength: number } | undefined;
  if (minLengthError) {
    return `${fieldLabel} must be at least ${minLengthError.requiredLength} characters.`;
  }
  const maxLengthError = errors['maxlength'] as { requiredLength: number } | undefined;
  if (maxLengthError) {
    return `${fieldLabel} must be at most ${maxLengthError.requiredLength} characters.`;
  }
  if (errors['pattern']) {
    return `${fieldLabel} does not meet the required format.`;
  }
  if (errors['passwordMismatch']) {
    return 'Passwords do not match.';
  }

  return `${fieldLabel} is invalid.`;
}

export function hasControlError(control: AbstractControl | null | undefined): boolean {
  return Boolean(control && control.invalid && (control.touched || control.dirty));
}
