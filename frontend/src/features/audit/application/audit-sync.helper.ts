import { httpClient } from '../../../core/http/httpClient';
import type { TeamAuditLog } from '../domain/audit.types';
import type { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';

let auditOutbox: OutboxQueueService | null = null;
export function registerAuditOutbox(outbox: OutboxQueueService | null): void {
  auditOutbox = outbox;
}

export async function syncAuditLogToBackend(teamId: string, log: TeamAuditLog): Promise<void> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
  const payload: Record<string, string | undefined> = {
    teamId: String(log.teamId || teamId || 'national').trim() || 'national',
    teamName: String(log.teamName || 'Coordinación Nacional').trim() || 'Coordinación Nacional',
    userName: String(log.userName || 'Usuario').trim() || 'Usuario',
    userRole: log.userRole ? String(log.userRole) : undefined,
    actionType: String(log.actionType || 'activity_update').trim(),
    title: String(log.title || 'Movimiento en Plataforma').trim() || 'Movimiento en Plataforma',
    detail: String(log.detail || log.title || 'Registro de auditoría').trim() || 'Registro de auditoría',
    fieldModified: log.fieldModified !== undefined ? String(log.fieldModified) : undefined,
    previousValue: log.previousValue !== undefined ? String(log.previousValue) : undefined,
    newValue: log.newValue !== undefined ? String(log.newValue) : undefined,
    phaseId: log.phaseId !== undefined ? String(log.phaseId) : undefined,
  };

  if (!token || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    auditOutbox?.enqueue({ entityType: 'audit', entityId: log.id, action: 'CREATE', endpoint: '/audit/logs', method: 'POST', payload }).catch(() => {});
    return;
  }

  try {
    await httpClient.post('/audit/logs', payload);
  } catch (err: any) {
    const status = err?.status || err?.statusCode;
    if (status !== 400 && status !== 404) {
      auditOutbox?.enqueue({ entityType: 'audit', entityId: log.id, action: 'CREATE', endpoint: '/audit/logs', method: 'POST', payload }).catch(() => {});
    }
  }
}

export async function fetchRemoteAuditLogs(): Promise<TeamAuditLog[]> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
  if (!token) return [];
  try {
    const res = await httpClient.get<TeamAuditLog[] | { data?: TeamAuditLog[]; logs?: TeamAuditLog[] }>('/audit/logs');
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.logs)) return res.logs;
    return [];
  } catch {
    return [];
  }
}
