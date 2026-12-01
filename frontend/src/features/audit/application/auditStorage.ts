import type { TeamAuditLog, TeamTelemetrySummary } from '../domain/audit.types';
import { getInitialAuditLogs } from './initialAuditLogs';
import { syncAuditLogToBackend } from './audit-sync.helper';

// Convierte una fecha ISO 8601 en texto relativo legible (ej. "Hace 15 min", "Ayer")
export const formatRelativeTime = (isoString: string): string => {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Justo ahora';
  if (diffMins < 60) return `Hace ${diffMins} min`;
  if (diffHours < 24) return `Hace ${diffHours} h`;
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays} d`;
  return date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
};

// Formatea una fecha ISO mostrando si ocurrió hoy o en una fecha anterior con su hora exacta
export const formatTimeHour = (isoString: string): string => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Hora inválida';
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const hour = date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  return isToday ? `Hoy, ${hour}` : `${date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}, ${hour}`;
};

// Formatea únicamente la fecha local legible (evitando desfase UTC nocturno)
export const formatLocalDate = (isoString: string): string => {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString.slice(0, 10);
  return date.toLocaleDateString('es-CO', { year: 'numeric', month: '2-digit', day: '2-digit' });
};

// Obtiene la bitácora de auditoría almacenada en localStorage para un equipo o carga semillas
export const getStoredAuditLogs = (teamId: string, leaderName = 'Líder'): TeamAuditLog[] => {
  try {
    const raw = localStorage.getItem(`misincol_audit_logs_${teamId}`);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return getInitialAuditLogs(teamId, leaderName);
};

// Guarda los últimos 50 registros de auditoría del equipo en localStorage
export const saveAuditLogs = (teamId: string, logs: TeamAuditLog[]): void => {
  try {
    localStorage.setItem(`misincol_audit_logs_${teamId}`, JSON.stringify(logs.slice(0, 50)));
  } catch (err) {
    console.warn('Error al guardar log de auditoría:', err);
  }
};

// Agrega un nuevo evento a la bitácora de auditoría del equipo y lo persiste
export const appendAuditLog = (
  teamId: string,
  entry: Omit<TeamAuditLog, 'id' | 'timestamp'>,
  leaderName = 'Líder'
): TeamAuditLog => {
  const logs = getStoredAuditLogs(teamId, leaderName);
  const newLog: TeamAuditLog = {
    ...entry,
    id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  const updated = [newLog, ...logs];
  saveAuditLogs(teamId, updated);
  syncAuditLogToBackend(teamId, newLog).catch(() => {});
  return newLog;
};

// Obtiene todos los registros de auditoría almacenados en localStorage para todos los equipos y el nivel nacional
export const getAllStoredAuditLogs = (): TeamAuditLog[] => {
  const all: TeamAuditLog[] = [];
  const seen = new Set<string>();
  try {
    if (typeof localStorage === 'undefined') return [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('misincol_audit_logs_')) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed: TeamAuditLog[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((entry) => {
            if (entry?.id && !seen.has(entry.id)) {
              seen.add(entry.id);
              all.push(entry);
            }
          });
        }
      }
    }
  } catch { /* fallback */ }
  return all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

// Calcula el resumen de telemetría (último acceso y última acción) para las tarjetas de supervisión
export const calculateTeamTelemetry = (teamId: string, leaderName = 'Líder'): TeamTelemetrySummary => {
  const logs = getStoredAuditLogs(teamId, leaderName);
  const lastLogin = logs.find((l) => l.actionType === 'login');
  const lastAction = logs.find((l) => l.actionType !== 'login') || logs[0];
  const lastLoginAt = lastLogin?.timestamp || logs[0]?.timestamp || new Date().toISOString();
  const diffHours = (Date.now() - new Date(lastLoginAt).getTime()) / 3600000;

  return {
    teamId,
    lastLoginAt,
    lastLoginFormatted: formatTimeHour(lastLoginAt),
    isRecentLogin: diffHours <= 24,
    lastActionTitle: lastAction?.title || 'Sin actividad registrada',
    lastActionDetail: lastAction?.detail || 'No se han reportado movimientos',
    lastActionAt: lastAction ? formatRelativeTime(lastAction.timestamp) : 'Sin fecha',
    lastActionType: lastAction?.actionType || 'login',
    totalActionsCount: logs.length,
  };
};
