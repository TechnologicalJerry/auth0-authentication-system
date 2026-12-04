import { useContext } from 'react';
import { NotificationContext } from '@/features/notifications/context/notification-context';
import type { NotificationContextValue } from '@/features/notifications/types/notification.types';

export function useNotifications(): NotificationContextValue {
  return useContext(NotificationContext);
}
