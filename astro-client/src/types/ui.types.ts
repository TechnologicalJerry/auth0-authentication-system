export type ThemeMode = 'light' | 'dark' | 'system';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger';

export interface NavigationItem {
  label: string;
  href: string;
  icon?: string;
  badge?: string;
  requiresAuth?: boolean;
}
