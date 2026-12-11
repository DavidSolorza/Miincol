import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registerAuditOutbox, syncAuditLogToBackend, fetchRemoteAuditLogs } from './audit-sync.helper';
import { httpClient } from '../../../core/http/httpClient';
import type { TeamAuditLog } from '../domain/audit.types';

describe('audit-sync.helper (Sincronización de Historial)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    registerAuditOutbox(null);
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => 'tok'), setItem: vi.fn(), removeItem: vi.fn() });
  });

  it('sanitiza campos vacíos al enviar POST /audit/logs', async () => {
    const postSpy = vi.spyOn(httpClient, 'post').mockResolvedValue({ id: 'a1' });
    const log: TeamAuditLog = {
      id: 'audit-1', teamId: '', teamName: '', userName: '', actionType: 'activity_add',
      title: '', detail: '', timestamp: new Date().toISOString(),
    };
    await syncAuditLogToBackend('team-pastos', log);
    expect(postSpy).toHaveBeenCalledWith('/audit/logs', expect.objectContaining({
      teamId: 'team-pastos',
      userName: 'Usuario',
      title: 'Movimiento en Plataforma',
      detail: 'Registro de auditoría',
    }));
  });

  it('encola en Outbox cuando falla la red o no hay token', async () => {
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => null) });
    const enqueued: any[] = [];
    registerAuditOutbox({ enqueue: vi.fn(async (m: any) => { enqueued.push(m); }) } as any);

    await syncAuditLogToBackend('team-wayuu', {
      id: 'audit-2', teamId: 'team-wayuu', userName: 'Hugo', actionType: 'login',
      title: 'Ingreso', detail: 'Acceso web', timestamp: new Date().toISOString(),
    });
    expect(enqueued).toHaveLength(1);
    expect(enqueued[0].entityType).toBe('audit');
    expect(enqueued[0].endpoint).toBe('/audit/logs');
  });

  it('fetchRemoteAuditLogs soporta respuestas envueltas en data o logs', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [{ id: 'r1', title: 'Login' }] });
    const logs = await fetchRemoteAuditLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0].id).toBe('r1');
  });
});
