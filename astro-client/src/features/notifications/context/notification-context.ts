import { createContext } from 'react';
import type { NotificationContextValue } from '@/features/notifications/types/notification.types';

const defaultNotificationContext: NotificationContextValue = {
  notifications: [],
  notify: () => '',
  notifySuccess: () => '',
  notifyError: () => '',
  notifyWarning: () => '',
  notifyInfo: () => '',
  dismissNotification: () => {},
  clearNotifications: () => {},
};

export const NotificationContext = createContext<NotificationContextValue>(
  defaultNotificationContext,
);
