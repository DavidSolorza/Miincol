import { httpClient } from '../../../core/http/httpClient';
import type { TeamAuditLog } from '../domain/audit.types';

let auditEndpointUnavailable = false;

export async function syncAuditLogToBackend(teamId: string, log: TeamAuditLog): Promise<void> {
  if (auditEndpointUnavailable) return;
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
  if (!token) return;

  const payload = {
    teamId: log.teamId || teamId || 'national',
    teamName: log.teamName || 'Coordinación Nacional',
    userName: log.userName || 'Usuario',
    userRole: log.userRole,
    actionType: log.actionType,
    title: log.title,
    detail: log.detail,
    fieldModified: log.fieldModified,
    previousValue: log.previousValue,
    newValue: log.newValue,
    phaseId: log.phaseId,
  };
  try {
    await httpClient.post('/audit/logs', payload);
  } catch (err: any) {
    if (err?.status === 404 || err?.statusCode === 404) {
      auditEndpointUnavailable = true;
    }
    /* Mantiene respaldo en localStorage cuando no hay conectividad o endpoint no desplegado */
  }
}

export async function fetchRemoteAuditLogs(): Promise<TeamAuditLog[]> {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_auth_token') : null;
  if (!token) return [];
  try {
    const res = await httpClient.get<TeamAuditLog[]>('/audit/logs');
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}
