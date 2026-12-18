import { Injectable, signal, inject } from '@angular/core';
import type { SystemRoleId } from '../domain/security.types';
import type { SystemUser, CreateSystemUserDto } from '../domain/security-users.types';
import type { TeamSupervisionSummary, CreateTeamDto } from '../../admin/domain/admin.types';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { INITIAL_SYSTEM_USERS, NATIONAL_ROLES, dedupeUsersList } from './security-users.helpers';
import { resolveTeamUsersToProvision } from './security-users-provision.helper';
import { mapBackendRoleToSystem, syncUserCreateToBackend, syncNewUsersToBackend, syncUserRoleToBackend, syncUserUpdateToBackend } from './security-users-sync.helper';
import { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';
import { httpClient } from '../../../core/http/httpClient';
import { serviceBus } from '../../../core/bus';
import { logSecurityAudit } from './security-users-audit.helper';
import { markUserAsDeleted, clearDeletedUser, filterDeletedUsers } from './security-deleted-users.helper';
import { resetUserPasswordInBackend } from './security-password-reset.helper';

const STORAGE_KEY = 'misincol_system_users_v1';
const ROLE_NAMES: Record<SystemRoleId, string> = { national_director: 'Coordinador de equipos', director_general: 'Director general', administradora: 'Administradora', team_leader: 'Líder de equipo', team_member: 'Misionero' };

@Injectable({ providedIn: 'root' })
export class SecurityUsersService {
  private readonly toastSvc = inject(ToastService);
  private readonly outbox = inject(OutboxQueueService, { optional: true });
  readonly users = signal<SystemUser[]>(this.loadUsers());
  readonly isSaving = signal<boolean>(false);

  constructor() {
    this.syncFromBackend();
    serviceBus.subscribe('auth:login', () => this.syncFromBackend());
    serviceBus.subscribe('offline:sync_reconcile', () => this.syncFromBackend());
  }
  private async syncFromBackend(): Promise<void> {
    if (typeof localStorage !== 'undefined') {
      if (!localStorage.getItem('misincol_auth_token')) return;
      try { const s = JSON.parse(localStorage.getItem('misincol_auth_session') || 'null'); if (s && s.role !== 'admin') return; } catch { /* ignore */ }
    }
    try {
      const res = await httpClient.get<any[]>('/users');
      if (Array.isArray(res) && res.length > 0) {
        const pending = this.outbox ? await this.outbox.getPendingEntityIds('user') : new Set<string>();
        const remote: SystemUser[] = filterDeletedUsers(res.map((u: any) => ({
          id: u.id || `usr-${Date.now()}`, fullName: u.fullName || u.name || 'Usuario', email: u.email?.trim().toLowerCase(),
          role: mapBackendRoleToSystem(u.role), teamId: u.teamId || undefined, teamName: u.teamName || undefined,
          territory: u.territory || (u.role === 'ROLE_NACIONAL' || u.role === 'ROLE_COORDINADORA_NACIONAL' ? 'Nacional • Colombia' : ''), phone: u.phone || '',
        })));
        const current = this.users();
        const merged = remote.map((r) => {
          const loc = current.find((l) => l.id === r.id || (l.email === r.email && l.teamId === r.teamId && l.role === r.role));
          if (loc && (pending.has(loc.id) || pending.has(r.id))) return loc;
          return loc ? { ...loc, ...r, role: r.role || loc.role } : r;
        });
        current.forEach((loc) => {
          const exists = merged.some((r) => r.email === loc.email && r.role === loc.role && (NATIONAL_ROLES.has(r.role) || r.teamId === loc.teamId));
          if (!exists && pending.has(loc.id)) merged.push(loc);
        });
        this.persist(dedupeUsersList(merged));
      }
    } catch { /* Usar respaldo de localStorage */ }
  }

  private loadUsers(): SystemUser[] {
    try { const stored = localStorage.getItem(STORAGE_KEY); const list: SystemUser[] = stored ? JSON.parse(stored) : INITIAL_SYSTEM_USERS; return dedupeUsersList(list); }
    catch { return INITIAL_SYSTEM_USERS; }
  }
  private persist(users: SystemUser[]): void {
    this.users.set(users);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(users)); } catch { /* ignore */ }
  }
  createUser(dto: CreateSystemUserDto): SystemUser {
    clearDeletedUser(dto.email, dto.teamId, dto.role);
    const newUser: SystemUser = { id: `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`, fullName: dto.fullName.trim(), email: dto.email.trim().toLowerCase(), role: dto.role, teamId: dto.teamId, teamName: dto.teamName, territory: dto.territory || '', phone: dto.phone || '' };
    this.persist([newUser, ...this.users()]);
    this.toastSvc.toast.success(`Colaborador ${newUser.fullName} registrado`, 'Usuario Creado');
    logSecurityAudit(newUser.teamId || 'national', newUser.teamName || 'Coordinación Nacional', 'user_create', 'Usuario Registrado', `Se creó cuenta para ${newUser.fullName} (${newUser.email})`, { fieldModified: 'Nuevo Usuario', newValue: newUser.fullName });
    syncUserCreateToBackend(dto, this.outbox || undefined).then(({ id: backendId }) => {
      if (!backendId) return;
      this.users.update((curr) => curr.map((u) => (u.id === newUser.id ? { ...u, id: backendId } : u)));
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.users())); } catch { /* ignore */ }
    });
    return newUser;
  }
  updateUser(userId: string, updates: Partial<SystemUser>): SystemUser | undefined {
    const prev = this.users();
    const target = prev.find((u) => u.id === userId);
    if (!target) return undefined;
    const merged: SystemUser = { ...target, ...updates };
    const updatedUsers = prev.map((u) => (u.id === userId ? merged : u));
    this.persist(updatedUsers);
    this.toastSvc.toast.success(`Datos de ${merged.fullName} actualizados`, 'Colaborador Editado');
    syncUserUpdateToBackend(merged, updates, updatedUsers, this.outbox || undefined);
    return merged;
  }
  deleteUser(userId: string): void {
    const prev = this.users();
    const target = prev.find((u) => u.id === userId);
    if (!target) return;
    markUserAsDeleted(target);
    const remaining = prev.filter((u) => u.id !== userId);
    this.persist(remaining);
    this.toastSvc.toast.info(`Colaborador ${target.fullName} eliminado`, 'Usuario Removido');
    httpClient.delete(`/users/${userId}`).catch(() => {});
    syncUserUpdateToBackend(target, {}, remaining, this.outbox || undefined);
    logSecurityAudit(target.teamId || 'national', target.teamName || 'Coordinación Nacional', 'user_delete', 'Usuario Eliminado', `Se eliminó la cuenta de ${target.fullName}`, { fieldModified: 'Usuario Eliminado', previousValue: target.fullName });
  }
  ensureTeamLeaderAndMembers(team: TeamSupervisionSummary, dto?: CreateTeamDto): void {
    const prev = new Set(this.users().map((u) => u.email.toLowerCase()));
    const updated = resolveTeamUsersToProvision(team, this.users(), dto);
    this.persist(updated);
    syncNewUsersToBackend(updated.filter((u) => !prev.has(u.email.toLowerCase())), team.accessPin);
  }
  updateUserRole(userId: string, newRole: SystemRoleId): void {
    const prev = this.users();
    const target = prev.find((u) => u.id === userId);
    if (!target) return;
    const roleName = ROLE_NAMES[newRole] || newRole;
    const prevRoleName = ROLE_NAMES[target.role] || target.role;
    const isNat = NATIONAL_ROLES.has(newRole);
    const updatedUser: SystemUser = { ...target, role: newRole, ...(isNat ? { teamId: undefined, teamName: 'Coordinación Nacional', territory: 'Nacional • Colombia' } : {}) };
    const updatedUsers = prev.map((u) => (u.id === userId ? updatedUser : u));
    this.persist(updatedUsers);
    syncUserRoleToBackend(userId, newRole, target.email).then(async (res) => {
      if (res.rejected) {
        this.persist(prev);
        this.toastSvc.toast.error(res.message || 'El servidor rechazó el cambio de rol.', 'Error al cambiar rol');
        return;
      }
      const synced = res.ok || await syncUserUpdateToBackend(updatedUser, {}, updatedUsers, this.outbox || undefined);
      if (synced) this.toastSvc.toast.success(`Rol de ${target.fullName} establecido en ${roleName}`, 'Seguridad');
      else this.toastSvc.toast.warning(`Cambio de rol de ${target.fullName} encolado para sincronizar`, 'Seguridad');
    }).catch(() => {});
    logSecurityAudit(target.teamId || 'national', target.teamName || 'Coordinación Nacional', 'role_update', 'Cambio de Rol de Acceso', `Rol de ${target.fullName} actualizado a ${roleName}`, { fieldModified: 'Rol de Usuario', previousValue: prevRoleName, newValue: roleName, userEmail: target.email });
  }
  async saveUsersToBackend(): Promise<boolean> {
    this.isSaving.set(true);
    try { this.persist(this.users()); await httpClient.post('/security/users/sync', { users: this.users() }); this.toastSvc.toast.success('Usuarios y roles sincronizados en el servidor', 'Seguridad'); return true; }
    catch { this.toastSvc.toast.error('No se pudieron sincronizar los usuarios en el servidor', 'Error de Seguridad'); return false; } finally { this.isSaving.set(false); }
  }
  async resetUserPassword(userId: string, newPassword: string, userEmail?: string): Promise<boolean> {
    this.isSaving.set(true);
    try {
      const res = await resetUserPasswordInBackend(userId, newPassword, userEmail);
      if (!res.ok) { this.toastSvc.toast.error(res.message || 'No se pudo cambiar la contraseña.', 'Error de Seguridad'); return false; }
      const target = this.users().find((u) => u.id === userId || (userEmail && u.email === userEmail.toLowerCase()));
      logSecurityAudit(target?.teamId || 'national', target?.teamName || 'Coordinación Nacional', 'security_update', 'Cambio de Contraseña', `Se actualizó la contraseña de ${target?.fullName || userEmail || userId}`);
      this.toastSvc.toast.success(`Contraseña actualizada para ${target?.fullName || userEmail || 'el usuario'}`, 'Seguridad');
      return true;
    } finally { this.isSaving.set(false); }
  }
  resetUsers(): void { this.persist(INITIAL_SYSTEM_USERS); this.toastSvc.toast.info('Listado restablecido a valores predeterminados', 'Seguridad'); }
}
