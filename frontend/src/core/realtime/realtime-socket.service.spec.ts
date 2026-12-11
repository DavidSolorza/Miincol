import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildWebSocketUrl, parseRealtimeMessage } from './realtime-ws.helper';
import { RealtimeSocketService } from './realtime-socket.service';
import { serviceBus } from '../bus';

describe('RealtimeSocketService & WebSocket Helpers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('construye la URL wss://.../ws?token=... desde ENV.apiBaseUrl', () => {
    expect(buildWebSocketUrl('https://misincol-api.servidor.blog/api', 'abc.123')).toBe(
      'wss://misincol-api.servidor.blog/ws?token=abc.123'
    );
    expect(buildWebSocketUrl('http://localhost:3000/api/', 'tok')).toBe(
      'ws://localhost:3000/ws?token=tok'
    );
  });

  it('parsea mensajes JSON válidos e ignora cadenas inválidas', () => {
    expect(parseRealtimeMessage('')).toBeNull();
    expect(parseRealtimeMessage('{bad')).toBeNull();
    const parsed = parseRealtimeMessage(JSON.stringify({ event: 'activities:updated', teamId: 'team-pastos' }));
    expect(parsed?.event).toBe('activities:updated');
    expect(parsed?.teamId).toBe('team-pastos');
  });

  it('agrupa eventos WebSocket seguidos con debounce de 500ms antes de publicar offline:sync_reconcile', async () => {
    vi.useFakeTimers();
    const instances: any[] = [];
    class MockWebSocket {
      static OPEN = 1;
      static CONNECTING = 0;
      readyState = 1;
      onopen: (() => void) | null = null;
      onmessage: ((e: { data: string }) => void) | null = null;
      onclose: (() => void) | null = null;
      onerror: (() => void) | null = null;
      send = vi.fn();
      close = vi.fn();
      constructor(public url: string) {
        instances.push(this);
      }
    }

    vi.stubGlobal('window', { addEventListener: vi.fn() });
    vi.stubGlobal('WebSocket', MockWebSocket as any);
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => 'jwt-token') });

    const received: any[] = [];
    const sub = serviceBus.subscribe('offline:sync_reconcile', (p) => { received.push(p); });

    const svc = new RealtimeSocketService();
    expect(instances).toHaveLength(1);
    expect(instances[0].url).toContain('/ws?token=jwt-token');

    instances[0].onopen?.();
    expect(svc.isConnected()).toBe(true);

    instances[0].onmessage?.({ data: JSON.stringify({ event: 'sync:invalidate', entity: 'activities' }) });
    instances[0].onmessage?.({ data: JSON.stringify({ event: 'objectives:updated', entity: 'objectives' }) });
    await vi.advanceTimersByTimeAsync(499);
    expect(received).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    await Promise.resolve();
    expect(received).toHaveLength(1);

    sub.unsubscribe();
    svc.disconnect();
    vi.useRealTimers();
  });

  it('cierra sesión y no reconecta al recibir session:timeout o código 4002', async () => {
    const instances: any[] = [];
    class MockWebSocket {
      static OPEN = 1; static CONNECTING = 0; readyState = 1;
      onopen: (() => void) | null = null; onmessage: ((e: { data: string }) => void) | null = null;
      onclose: ((e?: { code?: number }) => void) | null = null; onerror: (() => void) | null = null;
      send = vi.fn(); close = vi.fn();
      constructor(public url: string) { instances.push(this); }
    }
    vi.stubGlobal('window', { addEventListener: vi.fn() });
    vi.stubGlobal('WebSocket', MockWebSocket as any);
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => 'jwt-token'), removeItem: vi.fn() });
    const logouts: any[] = [];
    const sub = serviceBus.subscribe('auth:logout', (p) => { logouts.push(p); });
    const svc = new RealtimeSocketService();
    instances[0].onclose?.({ code: 4002 });
    await Promise.resolve();
    expect(logouts).toHaveLength(1);
    expect(instances).toHaveLength(1);
    sub.unsubscribe();
    svc.disconnect();
  });
});
