import { Injectable, signal } from '@angular/core';
import { ENV } from '../config/env.config';
import { serviceBus } from '../bus';
import { buildWebSocketUrl, parseRealtimeMessage } from './realtime-ws.helper';

const SYNC_EVENTS = new Set([
  'sync:invalidate',
  'teams:updated',
  'objectives:updated',
  'activities:updated',
  'reports:updated',
  'audit:updated',
  'notifications:updated',
  'security:updated',
  'calendar:updated',
  'calendar-events:updated',
]);

@Injectable({ providedIn: 'root' })
export class RealtimeSocketService {
  readonly isConnected = signal<boolean>(false);

  private socket: WebSocket | null = null;
  private activeToken: string | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private reconcileTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;

  constructor() {
    if (typeof window === 'undefined') return;
    serviceBus.subscribe('auth:login', () => this.connect());
    serviceBus.subscribe('auth:logout', () => this.disconnect());
    serviceBus.subscribe('network:status', ({ isOnline }) => {
      if (isOnline) this.connect();
      else this.disconnect();
    });
    window.addEventListener?.('pageshow', (evt: PageTransitionEvent) => { if (evt?.persisted) this.connect(); });
    this.connect();
  }

  connect(): void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
    if (!token) return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      if (this.activeToken === token) return;
      this.disconnect();
    }

    this.clearTimers();
    try {
      this.activeToken = token;
      const ws = new WebSocket(buildWebSocketUrl(ENV.apiBaseUrl, token));
      this.socket = ws;

      ws.onopen = () => {
        this.isConnected.set(true);
        this.reconnectAttempts = 0;
        this.startHeartbeat();
      };

      ws.onmessage = (evt) => {
        const msg = parseRealtimeMessage(evt.data);
        if (!msg || msg.event === 'pong') return;
        if (msg.event === 'session:timeout') { this.handleSecurityTimeout(); return; }
        if (msg.event === 'notification:push') { serviceBus.publish('notification:push', (msg as any).data || msg); return; }
        if (SYNC_EVENTS.has(msg.event)) this.scheduleReconcile(msg.timestamp);
      };

      ws.onclose = (evt) => {
        this.isConnected.set(false);
        this.stopHeartbeat();
        this.socket = null;
        if (evt?.code === 4002) { this.handleSecurityTimeout(); return; }
        this.scheduleReconnect();
      };

      ws.onerror = () => this.isConnected.set(false);
    } catch { this.isConnected.set(false); this.scheduleReconnect(); }
  }

  private handleSecurityTimeout(): void {
    this.disconnect();
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('logout_reason', 'Tu sesión se cerró automáticamente por seguridad. Inicia sesión nuevamente.');
      if (typeof localStorage !== 'undefined') localStorage.removeItem('misincol_auth_token');
    } catch { /* ignore */ }
    serviceBus.publish('auth:logout', undefined);
  }

  disconnect(): void {
    this.clearTimers();
    this.isConnected.set(false);
    this.activeToken = null;
    if (this.socket) {
      try { this.socket.close(); } catch { /* ignore */ }
      this.socket = null;
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        try { this.socket.send(JSON.stringify({ event: 'ping' })); } catch { /* ignore */ }
      }
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) { clearInterval(this.heartbeatTimer); this.heartbeatTimer = null; }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
    if (!token || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
    const delay = Math.min(30000, 3000 * Math.pow(2, this.reconnectAttempts));
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private scheduleReconcile(timestamp?: string): void {
    if (this.reconcileTimer) clearTimeout(this.reconcileTimer);
    this.reconcileTimer = setTimeout(() => {
      this.reconcileTimer = null;
      serviceBus.publish('offline:sync_reconcile', {
        timestamp: timestamp || new Date().toISOString(),
        syncedCount: 0,
      });
    }, 500);
  }

  private clearTimers(): void {
    this.stopHeartbeat();
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    if (this.reconcileTimer) { clearTimeout(this.reconcileTimer); this.reconcileTimer = null; }
  }
}
