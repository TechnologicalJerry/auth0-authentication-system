export type NotificationSeverity = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
  id: string;
  severity: NotificationSeverity;
  title: string;
  message?: string;
  durationMs?: number;
  createdAt: number;
}

export interface NotifyInput {
  severity?: NotificationSeverity;
  title: string;
  message?: string;
  durationMs?: number;
}

export interface NotificationContextValue {
  notifications: readonly AppNotification[];
  notify: (input: NotifyInput) => string;
  notifySuccess: (title: string, message?: string) => string;
  notifyError: (title: string, message?: string) => string;
  notifyWarning: (title: string, message?: string) => string;
  notifyInfo: (title: string, message?: string) => string;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;
}
