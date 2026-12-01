import { appendAuditLog } from '../../audit/application/auditStorage';
import type { AuditActionType } from '../../audit/domain/audit.types';
import { serviceBus } from '../../../core/bus';

export function logSecurityAudit(
  teamId: string,
  teamName: string,
  actionType: AuditActionType,
  title: string,
  detail: string,
  extra?: { fieldModified?: string; previousValue?: string; newValue?: string; userEmail?: string }
): void {
  const entry = {
    teamId: teamId || 'national',
    teamName: teamName || 'Coordinación Nacional',
    userName: 'Coordinador de Equipos',
    userRole: 'Coordinador de equipos',
    actionType,
    title,
    detail,
    fieldModified: extra?.fieldModified,
    previousValue: extra?.previousValue,
    newValue: extra?.newValue,
  };
  appendAuditLog(entry.teamId, entry, entry.userName);
  serviceBus.publish('audit:log', { ...entry, userEmail: extra?.userEmail });
}
