/**
 * Formats an ISO timestamp into a concise human-readable date string.
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return 'Never';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Invalid date';
  return parsed.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * Derives initials for user avatar fallbacks.
 */
export function getUserInitials(displayName?: string | null, email?: string): string {
  const source = displayName?.trim() || email?.trim() || 'AU';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
