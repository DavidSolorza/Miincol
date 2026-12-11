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
    ROLE_NACIONAL: 'national_director', ROLE_DIRECTOR_GENERAL: 'director_general',
    ROLE_ADMINISTRADORA: 'administradora', ROLE_LIDER: 'team_leader', ROLE_USUARIO: 'team_member',
  };
  return map[role] || 'team_member';
}

function hasAuthToken(): boolean {
  try {
    return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('misincol_auth_token'));
  } catch {
    return false;
  }
}

export async function syncUserCreateToBackend(
  dto: CreateSystemUserDto,
  outbox?: OutboxQueueService
): Promise<{ id: string | null; rejected?: boolean }> {
  if (!hasAuthToken()) return { id: null };
  const teamSlug = (dto.teamId || 'misincol').replace(/^team-/, '').toLowerCase();
  const payload = {
    email: dto.email.trim().toLowerCase(),
    fullName: dto.fullName.trim(),
    password: `${teamSlug}2026`,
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
  newlyAdded: Array<{ fullName: string; email: string; role: SystemRoleId; teamId?: string; teamName?: string; phone?: string; territory?: string }>
): void {
  newlyAdded.forEach((u) => {
    syncUserCreateToBackend({
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      teamId: u.teamId,
      teamName: u.teamName,
      phone: u.phone,
      territory: u.territory,
    }).catch(() => {});
  });
}

export async function syncUserRoleToBackend(userId: string, newRole: SystemRoleId): Promise<boolean> {
  if (!hasAuthToken()) return false;
  try {
    await httpClient.patch(`/users/${userId}/role`, {
      role: mapSystemRoleToBackend(newRole),
    });
    return true;
  } catch (err) {
    console.error(`Error al actualizar rol de ${userId} en el backend:`, err);
    return false;
  }
}

let lastUsersSyncAt = 0;
let inFlightUsersSync: Promise<boolean> | null = null;

export async function syncUserUpdateToBackend(
  user: { id: string; role?: SystemRoleId },
  updates: { role?: SystemRoleId },
  allUsers: any[],
  outbox?: OutboxQueueService
): Promise<boolean> {
  if (updates.role) {
    syncUserRoleToBackend(user.id, updates.role).catch(() => {});
  }

  if (!hasAuthToken()) return false;

  const now = Date.now();
  if (inFlightUsersSync && now - lastUsersSyncAt < 1500) {
    return inFlightUsersSync;
  }

  lastUsersSyncAt = now;
  const payload = { users: allUsers };

  inFlightUsersSync = httpClient.post('/security/users/sync', payload)
    .then(() => true)
    .catch(() => {
      if (outbox) {
        outbox.enqueue({
          entityType: 'user',
          entityId: user.id,
          action: 'UPDATE',
          endpoint: '/security/users/sync',
          method: 'POST',
          payload,
        }).catch(() => {});
      }
      return false;
    })
    .finally(() => {
      inFlightUsersSync = null;
    });

  return inFlightUsersSync;
}
