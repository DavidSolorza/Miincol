export type NotificationCategory = 'SECURITY' | 'NOTES_AGENDA' | 'PDM_CRITICAL' | 'SYSTEM';
export type NotificationSeverity = 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
export type NotificationPriority = 'HIGH' | 'NORMAL';
export type NotificationChannel = 'PUSH_PRIORITY' | 'EMAIL_NORMAL';

export interface InAppNotification {
  id: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  priority?: NotificationPriority;
  channel?: NotificationChannel;
  title: string;
  message: string;
  targetUserEmail?: string;
  targetRole?: string;
  teamId?: string;
  teamName?: string;
  eventId?: string;
  targetView?: string;
  actionUrl?: string;
  isRead: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface PushSubscriptionPayload {
  endpoint: string;
  token?: string;
  platform: string;
  userAgent?: string;
}

export interface EmitNotificationPayload {
  category: NotificationCategory;
  severity?: NotificationSeverity;
  title: string;
  message: string;
  targetUserEmail?: string;
  targetRole?: string;
  teamId?: string;
  teamName?: string;
  metadata?: Record<string, any>;
  sendEmail?: boolean;
}

