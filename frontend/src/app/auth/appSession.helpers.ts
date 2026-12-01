import { serviceBus } from '../../core/bus';
import { appendAuditLog } from '../../features/audit/application/auditStorage';

export function recordLoginAudit(
  teamId: string,
  teamName: string,
  userName: string,
  userRole: string,
  detail: string
): void {
  const payload = {
    teamId: teamId || 'national',
    teamName: teamName || 'Coordinación Nacional',
    userName: userName || 'Usuario',
    userRole,
    actionType: 'login' as const,
    title: 'Ingreso al Sistema',
    detail,
  };
  appendAuditLog(payload.teamId, payload, payload.userName);
  serviceBus.publish('audit:log', payload);
  serviceBus.publish('auth:login', {
    role: userRole.toLowerCase().includes('coordinador') ? 'admin' : 'team',
    teamId: payload.teamId,
  });
}
