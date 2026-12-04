import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { NotificationContext } from '@/features/notifications/context/notification-context';
import type {
  AppNotification,
  NotificationContextValue,
  NotificationSeverity,
  NotifyInput,
} from '@/features/notifications/types/notification.types';

const MAX_ACTIVE_NOTIFICATIONS = 5;
const DEFAULT_DISMISS_MS = 5500;

function sanitizeNotificationCopy(input: string | undefined): string | undefined {
  if (!input) return undefined;
  return input
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .slice(0, 260);
}

const SEVERITY_STYLES: Record<
  NotificationSeverity,
  { container: string; icon: typeof Info; role: 'alert' | 'status' }
> = {
  success: {
    container:
      'border-emerald-200 bg-white text-emerald-950 dark:border-emerald-900/70 dark:bg-slate-900 dark:text-emerald-100',
    icon: CheckCircle2,
    role: 'status',
  },
  error: {
    container:
      'border-rose-200 bg-white text-rose-950 dark:border-rose-900/70 dark:bg-slate-900 dark:text-rose-100',
    icon: XCircle,
    role: 'alert',
  },
  warning: {
    container:
      'border-amber-200 bg-white text-amber-950 dark:border-amber-900/70 dark:bg-slate-900 dark:text-amber-100',
    icon: AlertTriangle,
    role: 'alert',
  },
  info: {
    container:
      'border-blue-200 bg-white text-slate-900 dark:border-blue-900/70 dark:bg-slate-900 dark:text-slate-100',
    icon: Info,
    role: 'status',
  },
};

const ICON_COLOR: Record<NotificationSeverity, string> = {
  success: 'text-emerald-600 dark:text-emerald-400',
  error: 'text-rose-600 dark:text-rose-400',
  warning: 'text-amber-600 dark:text-amber-400',
  info: 'text-blue-600 dark:text-blue-400',
};

/**
 * Accessible centralized toast notification system mounted inside AppShell.
 */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissNotification = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearNotifications = useCallback(() => {
    for (const timer of timersRef.current.values()) {
      clearTimeout(timer);
    }
    timersRef.current.clear();
    setNotifications([]);
  }, []);

  const notify = useCallback(
    (input: NotifyInput): string => {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const severity: NotificationSeverity = input.severity ?? 'info';
      const durationMs = input.durationMs ?? (severity === 'error' ? 8000 : DEFAULT_DISMISS_MS);

      const entry: AppNotification = {
        id,
        severity,
        title: sanitizeNotificationCopy(input.title) ?? 'Notification',
        message: sanitizeNotificationCopy(input.message),
        durationMs,
        createdAt: Date.now(),
      };

      setNotifications((prev) => [entry, ...prev].slice(0, MAX_ACTIVE_NOTIFICATIONS));

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          dismissNotification(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismissNotification],
  );

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      for (const timer of map.values()) {
        clearTimeout(timer);
      }
      map.clear();
    };
  }, []);

  const contextValue = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      notify,
      notifySuccess: (title, message) => notify({ severity: 'success', title, message }),
      notifyError: (title, message) => notify({ severity: 'error', title, message }),
      notifyWarning: (title, message) => notify({ severity: 'warning', title, message }),
      notifyInfo: (title, message) => notify({ severity: 'info', title, message }),
      dismissNotification,
      clearNotifications,
    }),
    [clearNotifications, dismissNotification, notifications, notify],
  );

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions removals"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      >
        {notifications.map((item) => {
          const style = SEVERITY_STYLES[item.severity];
          const IconComponent = style.icon;
          return (
            <div
              key={item.id}
              role={style.role}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-lg ring-1 ring-slate-900/5 dark:ring-white/5 ${style.container}`}
            >
              <IconComponent className={`mt-0.5 h-5 w-5 shrink-0 ${ICON_COLOR[item.severity]}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{item.title}</p>
                {item.message && (
                  <p className="mt-0.5 text-xs leading-relaxed opacity-85">{item.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissNotification(item.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 opacity-60 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </NotificationContext.Provider>
  );
}
