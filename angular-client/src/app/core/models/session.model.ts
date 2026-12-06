export type NotificationSeverity = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  readonly id: string;
  readonly severity: NotificationSeverity;
  readonly title: string;
  readonly message?: string;
  readonly durationMs: number;
}

export interface ModalConfig {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly destructive?: boolean;
}

export interface NavigationItem {
  readonly id: string;
  readonly label: string;
  readonly route: string;
  readonly exact?: boolean;
  readonly badge?: string;
}

export interface UserSessionSummary {
  readonly id: string;
  readonly deviceLabel: string;
  readonly browser: string;
  readonly ipAddress: string | null;
  readonly createdAt: string;
  readonly lastActivityAt: string;
  readonly isCurrent: boolean;
}
