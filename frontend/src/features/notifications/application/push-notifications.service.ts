import { Injectable, signal, inject } from '@angular/core';
import { httpClient } from '../../../core/http/httpClient';
import { serviceBus } from '../../../core/bus';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { NotificationsService } from './notifications.service';
import type { InAppNotification } from '../domain/notification.types';

@Injectable({ providedIn: 'root' })
export class PushNotificationsService {
  private readonly toastSvc = inject(ToastService, { optional: true });
  private readonly notificationsSvc = inject(NotificationsService);

  readonly permissionState = signal<NotificationPermission | 'unsupported'>(this.readPermission());
  readonly isRegistering = signal<boolean>(false);
  readonly isSubscribed = signal<boolean>(false);

  constructor() {
    this.checkStatus();
    serviceBus.subscribe('auth:login', () => this.checkStatus());
    serviceBus.subscribe('notification:push', (payload) => this.handleIncomingPush(payload));
  }

  private readPermission(): NotificationPermission | 'unsupported' {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }

  async checkStatus(): Promise<void> {
    if (typeof localStorage !== 'undefined' && !localStorage.getItem('misincol_auth_token')) return;
    this.permissionState.set(this.readPermission());
    try {
      const res = await httpClient.get<{ active?: boolean; count?: number; subscriptions?: unknown[] }>('/notifications/push-status');
      this.isSubscribed.set(Boolean(res?.active || (res?.count && res.count > 0) || (res?.subscriptions && res.subscriptions.length > 0)));
    } catch { /* ignore */ }
  }

  async requestAndRegister(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      this.toastSvc?.toast.warning('Este navegador no soporta notificaciones push.', 'Notificaciones');
      return false;
    }
    this.isRegistering.set(true);
    try {
      const perm = await Notification.requestPermission();
      this.permissionState.set(perm);
      if (perm !== 'granted') {
        this.toastSvc?.toast.warning('Permiso de notificaciones denegado en el navegador.', 'Notificaciones');
        return false;
      }
      const deviceKey = this.getOrCreateDeviceToken();
      await httpClient.post('/notifications/push-subscriptions', {
        endpoint: `web://misincol.app/push/${deviceKey}`,
        token: deviceKey,
        platform: navigator.platform || 'web',
        userAgent: navigator.userAgent,
      });
      this.isSubscribed.set(true);
      this.toastSvc?.toast.success('Alertas prioritarias activadas en este dispositivo.', 'Notificaciones Push');
      return true;
    } catch (err: any) {
      this.toastSvc?.toast.error(err?.message || 'No se pudo registrar la suscripción push.', 'Notificaciones');
      return false;
    } finally {
      this.isRegistering.set(false);
    }
  }

  navigateFromNotification(notif: InAppNotification): void {
    const teamId = notif.teamId || notif.metadata?.['teamId'];
    if (teamId) serviceBus.publish('team:select', { teamId });

    const targetView = notif.targetView || notif.metadata?.['targetView'];
    const isCalendar = targetView === 'calendar' || Boolean(notif.eventId || notif.metadata?.['eventId']) || notif.category === 'NOTES_AGENDA';
    serviceBus.publish('ui:view_change', { view: isCalendar ? 'calendar' : 'plans' });
    this.notificationsSvc.closePopover();
  }

  private handleIncomingPush(payload: Record<string, any>): void {
    const notif: InAppNotification = {
      id: payload['id'] || `push-${Date.now()}`,
      category: payload['category'] || 'PDM_CRITICAL',
      severity: payload['severity'] || 'WARNING',
      priority: 'HIGH',
      channel: 'PUSH_PRIORITY',
      title: payload['title'] || 'Alerta Prioritaria',
      message: payload['message'] || 'Tienes una actualización prioritaria en MISINCOL.',
      teamId: payload['teamId'],
      teamName: payload['teamName'],
      eventId: payload['eventId'],
      targetView: payload['targetView'],
      isRead: false,
      metadata: payload['metadata'] || payload,
      createdAt: payload['createdAt'] || new Date().toISOString(),
    };
    this.notificationsSvc.notifications.update((list) => [notif, ...list.filter((n) => n.id !== notif.id)]);
    this.toastSvc?.toast.warning(notif.message, `Prioritaria: ${notif.title}`, 6000);

    if (typeof document !== 'undefined' && document.hidden && this.readPermission() === 'granted') {
      const nativeNotif = new Notification(notif.title, { body: notif.message, tag: notif.id });
      nativeNotif.onclick = () => {
        window.focus();
        this.navigateFromNotification(notif);
        nativeNotif.close();
      };
    }
  }

  private getOrCreateDeviceToken(): string {
    const key = 'misincol_push_device_token';
    try {
      const existing = localStorage.getItem(key);
      if (existing) return existing;
      const created = `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(key, created);
      return created;
    } catch {
      return `web-${Date.now()}`;
    }
  }
}
