import type { SystemRoleId } from '../domain/security.types';
import type { CreateSystemUserDto } from '../domain/security-users.types';
import type { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';
import { httpClient } from '../../../core/http/httpClient';
import { serviceBus } from '../../../core/bus';

export function mapSystemRoleToBackend(role: SystemRoleId): string {
  const map: Record<SystemRoleId, string> = {
    national_director: 'ROLE_NACIONAL', director_general: 'ROLE_DIRECTOR_GENERAL',
    administradora: 'ROLE_ADMINISTRADORA', team_leader: 'ROLE_LIDER', team_member: 'ROLE_USUARIO',
  };
  return map[role] || 'ROLE_USUARIO';
}

export function mapBackendRoleToSystem(role: string): SystemRoleId {
  const map: Record<string, SystemRoleId> = {
    ROLE_NACIONAL: 'national_director', ROLE_COORDINADORA_NACIONAL: 'national_director', national_director: 'national_director',
    coordinadora_nacional: 'national_director', 'coordinadora nacional': 'national_director', coordinadora: 'national_director',
    ROLE_DIRECTOR_GENERAL: 'director_general', director_general: 'director_general',
    ROLE_ADMINISTRADORA: 'administradora', administradora: 'administradora',
    ROLE_LIDER: 'team_leader', team_leader: 'team_leader',
    ROLE_USUARIO: 'team_member', team_member: 'team_member',
  };
  return map[role] || map[String(role || '').trim().toLowerCase()] || 'team_member';
}

function hasAuthToken(): boolean {
  try {
    return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('misincol_auth_token'));
  } catch {
    return false;
  }
}

function resolveTeamPinSlug(teamId?: string, teamName?: string): string {
  const rawId = (teamId || '').replace(/^team-/, '').trim().toLowerCase();
  if (rawId && !/^\d+$/.test(rawId) && !/^[0-9a-f-]{20,}$/i.test(rawId)) return rawId;
  const cleanName = (teamName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return cleanName || 'misincol';
}

export async function syncUserCreateToBackend(
  dto: CreateSystemUserDto & { accessPin?: string },
  outbox?: OutboxQueueService
): Promise<{ id: string | null; rejected?: boolean }> {
  if (!hasAuthToken()) return { id: null };
  const teamSlug = resolveTeamPinSlug(dto.teamId, dto.teamName);
  const payload = {
    email: dto.email.trim().toLowerCase(),
    fullName: dto.fullName.trim(),
    password: dto.accessPin?.trim() || `${teamSlug}2026`,
    role: mapSystemRoleToBackend(dto.role),
    teamId: dto.teamId || undefined,
    teamName: dto.teamName || undefined,
    territory: dto.territory || undefined,
  };

  try {
    const res = await httpClient.post<{ id?: string }>('/users', payload);
    return { id: res?.id || null };
  } catch (err: any) {
    const status = err?.status || err?.statusCode;
    const msg = err?.message || 'No se pudo guardar el usuario en el servidor.';
    if (status && status >= 400 && status < 500) {
      serviceBus.publish('ui:toast', { title: 'No se pudo crear usuario', message: msg, type: 'error' });
      return { id: null, rejected: true };
    }
    if (outbox) {
      outbox.enqueue({ entityType: 'user', entityId: `usr-${Date.now()}`, action: 'CREATE', endpoint: '/users', method: 'POST', payload }).catch(() => {});
    }
    return { id: null };
  }
}

export function syncNewUsersToBackend(
  newlyAdded: Array<{ fullName: string; email: string; role: SystemRoleId; teamId?: string; teamName?: string; phone?: string; territory?: string }>,
  accessPin?: string
): void {
  newlyAdded.forEach((u) => {
    syncUserCreateToBackend({
      fullName: u.fullName, email: u.email, role: u.role, teamId: u.teamId,
      teamName: u.teamName, phone: u.phone, territory: u.territory, accessPin,
    }).catch(() => {});
  });
}

export interface RoleSyncResult { ok: boolean; rejected?: boolean; status?: number; message?: string; }

export async function syncUserRoleToBackend(userId: string, newRole: SystemRoleId, userEmail?: string): Promise<RoleSyncResult> {
  if (!hasAuthToken()) return { ok: false };
  const backendRole = mapSystemRoleToBackend(newRole);
  let lastErr: any = null;
  try {
    if (!userId.startsWith('usr-')) {
      await httpClient.patch(`/users/${userId}/role`, { role: backendRole });
      return { ok: true };
    }
  } catch (err: any) { lastErr = err; console.error(`Error al actualizar rol de ${userId}:`, err); }

  const st = lastErr?.status || lastErr?.statusCode;
  if (userEmail && (userId.startsWith('usr-') || st === 404)) {
    try {
      const list = await httpClient.get<Array<{ id?: string; email?: string }>>('/users');
      const match = Array.isArray(list) ? list.find((u) => String(u.email || '').trim().toLowerCase() === userEmail.trim().toLowerCase()) : undefined;
      if (match?.id) {
        await httpClient.patch(`/users/${match.id}/role`, { role: backendRole });
        return { ok: true };
      }
    } catch (err2: any) { lastErr = err2; }
  }
  const finalStatus = lastErr?.status || lastErr?.statusCode;
  return { ok: false, status: finalStatus, message: lastErr?.message, rejected: Boolean(finalStatus && finalStatus >= 400 && finalStatus < 500 && finalStatus !== 404) };
}

let lastUsersSyncAt = 0;
let inFlightUsersSync: Promise<boolean> | null = null;

export async function syncUserUpdateToBackend(
  user: { id: string; email?: string; role?: SystemRoleId },
  updates: { role?: SystemRoleId; fullName?: string; email?: string; phone?: string; teamId?: string },
  allUsers: any[],
  outbox?: OutboxQueueService
): Promise<boolean> {
  if (updates.role) {
    const res = await syncUserRoleToBackend(user.id, updates.role, user.email).catch(() => ({ ok: false } as RoleSyncResult));
    if (res.rejected) {
      serviceBus.publish('ui:toast', { title: 'Error al cambiar rol', message: res.message || 'El servidor rechazó el rol seleccionado.', type: 'error' });
      return false;
    }
    const onlyRoleChanged = !updates.fullName && !updates.email && !updates.phone && !updates.teamId;
    if (res.ok && onlyRoleChanged) return true;
  }

  if (!hasAuthToken()) return false;

  const now = Date.now();
  if (inFlightUsersSync && now - lastUsersSyncAt < 1500) return inFlightUsersSync;

  lastUsersSyncAt = now;
  const payload = { users: allUsers };
  inFlightUsersSync = httpClient.post('/security/users/sync', payload)
    .then(() => true)
    .catch(() => {
      if (outbox) outbox.enqueue({ entityType: 'user', entityId: user.id, action: 'UPDATE', endpoint: '/security/users/sync', method: 'POST', payload }).catch(() => {});
      return false;
    })
    .finally(() => { inFlightUsersSync = null; });
  return inFlightUsersSync;
}
