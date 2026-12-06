import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({
  name: 'initials',
})
export class InitialsPipe implements PipeTransform {
  public transform(value: string | null | undefined, fallback = 'U'): string {
    if (!value || !value.trim()) return fallback;
    const parts = value.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return (parts[0] ?? fallback).slice(0, 2).toUpperCase();
    }
    const first = parts[0]?.[0] ?? '';
    const last = parts[parts.length - 1]?.[0] ?? '';
    return `${first}${last}`.toUpperCase() || fallback;
  }
}
