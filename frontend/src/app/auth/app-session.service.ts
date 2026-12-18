import { Injectable, signal, inject } from '@angular/core';
import type { TeamSupervisionSummary } from '../../features/admin/domain/admin.types';
import { type AuthSession, STORAGE_KEY_AUTH } from './appSession.types';
import { ToastService } from '../../shared/components/toast/toast.service';
import { serviceBus } from '../../core/bus';
import { recordLoginAudit } from './appSession.helpers';

@Injectable({ providedIn: 'root' })
export class AppSessionService {
  private readonly toastService = inject(ToastService);

  readonly session = signal<AuthSession | null>(this.loadInitialSession());
  readonly activeTeamId = signal<string>(this.session()?.teamId || 'team-wayuu');
  readonly isAdminPreview = signal<boolean>(false);
  readonly activeView = signal<'plans' | 'general' | 'superadmin' | 'security' | 'audit' | 'monthly-budget' | 'calendar'>(
    this.isDashboardRole(this.session()?.role) ? 'superadmin' : 'general'
  );

  private isDashboardRole(role?: string): boolean {
    return role === 'admin' || role === 'director_general' || role === 'administradora';
  }

  constructor() {
    serviceBus.subscribe('auth:logout', () => {
      if (this.session()) {
        this.handleLogout();
        const reason = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('logout_reason') : null;
        this.toastService.toast.warning(
          reason || 'Tu sesión se cerró por seguridad. Inicia sesión nuevamente.',
          'Sesión Finalizada'
        );
      }
    });
    serviceBus.subscribe('team:select', ({ teamId }) => this.activeTeamId.set(teamId));
    serviceBus.subscribe('ui:view_change', ({ view }) => {
      const role = this.session()?.role;
      const isDash = this.isDashboardRole(role);
      if ((view === 'dashboard' || view === 'supervision') && isDash) { this.isAdminPreview.set(false); this.activeView.set('superadmin'); }
      else if (view === 'security' && role === 'admin') { this.isAdminPreview.set(false); this.activeView.set('security'); }
      else if (view === 'audit' && isDash) { this.isAdminPreview.set(false); this.activeView.set('audit'); }
      else if (view === 'calendar') { this.isAdminPreview.set(false); this.activeView.set('calendar'); }
      else { this.activeView.set('plans'); }
    });
  }

  private loadInitialSession(): AuthSession | null {
    try {
      const s = localStorage.getItem(STORAGE_KEY_AUTH);
      if (!s) return null;
      if (typeof navigator !== 'undefined' && navigator.onLine !== false && !localStorage.getItem('misincol_auth_token')) { localStorage.removeItem(STORAGE_KEY_AUTH); return null; }
      return JSON.parse(s);
    } catch { return null; }
  }

  handleAdminLogin(teamContext?: TeamSupervisionSummary): void {
    const backendRole = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_backend_role') || undefined : undefined;
    const backendName = typeof localStorage !== 'undefined' ? localStorage.getItem('misincol_backend_fullname') || undefined : undefined;
    const isCoordNacional = backendRole?.toUpperCase() === 'ROLE_COORDINADORA_NACIONAL';
    const roleLabel = isCoordNacional ? 'Coordinadora Nacional' : 'Coordinador de equipos';
    const userName = teamContext ? `${teamContext.leader} (Coordinador y Líder)` : backendName || (isCoordNacional ? 'Coordinadora Nacional' : 'Coordinador de Equipos');
    const newSession: AuthSession = { role: 'admin', teamId: teamContext?.id, userName, backendRole, displayRoleLabel: isCoordNacional ? 'Coordinadora Nacional' : undefined };
    this.session.set(newSession);
    try { localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(newSession)); } catch { /* ignore */ }
    recordLoginAudit(
      teamContext?.id || 'national', teamContext?.name || 'Coordinación Nacional',
      teamContext?.leader || backendName || 'Hugo Solorza', roleLabel,
      teamContext ? `Acceso nacional con contexto de misión ${teamContext.name}` : `Inicio de sesión (${roleLabel})`
    );
    if (teamContext?.id) this.activeTeamId.set(teamContext.id);
    this.activeView.set('superadmin');
    this.isAdminPreview.set(false);
    serviceBus.publish('auth:login', { role: 'admin', teamId: teamContext?.id });
    this.toastService.toast.success(teamContext ? `Bienvenido ${teamContext.leader} (Acceso Nacional)` : `Sesión iniciada como ${roleLabel}`, 'Bienvenido');
  }

  handleDirectorGeneralLogin(name = 'Director General'): void { this.startObserverSession('director_general', name, 'Director general', 'Inicio de sesión de supervisión ejecutiva'); }

  handleAdministradoraLogin(name = 'Administradora'): void { this.startObserverSession('administradora', name, 'Administradora', 'Inicio de sesión de contabilidad y auditoría (solo lectura)'); }

  private startObserverSession(role: 'director_general' | 'administradora', name: string, label: string, detail: string): void {
    const newSession: AuthSession = { role, userName: name };
    this.session.set(newSession);
    try { localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(newSession)); } catch { /* ignore */ }
    recordLoginAudit('national', 'Coordinación Nacional', name, label, detail);
    this.activeView.set('superadmin'); this.isAdminPreview.set(false);
    serviceBus.publish('auth:login', { role: 'admin', teamId: 'national' });
    this.toastService.toast.success(`Bienvenido(a) ${name} (${label})`, 'Sesión Iniciada');
  }

  handleTeamLogin(team?: TeamSupervisionSummary, isNationalAdmin = false): void {
    if (!team) return;
    const role = isNationalAdmin ? 'admin' : 'team';
    const newSession: AuthSession = {
      role,
      teamId: team.id,
      userName: isNationalAdmin ? `${team.leader} (Coordinador y Líder)` : team.leader,
    };
    this.session.set(newSession);
    try { localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(newSession)); } catch { /* ignore */ }
    recordLoginAudit(
      team.id,
      team.name,
      team.leader,
      isNationalAdmin ? 'Coordinador de equipos' : 'Líder de equipo',
      `Inicio de sesión territorial de ${team.leader}${isNationalAdmin ? ' (Rol Nacional)' : ''}`
    );
    this.activeTeamId.set(team.id); this.activeView.set('general'); this.isAdminPreview.set(false);
    serviceBus.publish('auth:login', { role: isNationalAdmin ? 'admin' : 'team', teamId: team.id });
    this.toastService.toast.success(
      isNationalAdmin ? `Bienvenido ${team.leader} (Misión ${team.name} • Rol Nacional)` : `Bienvenido equipo ${team.name}`,
      'Sesión Iniciada'
    );
  }

  handleMemberLogin(team?: TeamSupervisionSummary, memberName = 'Misionero'): void {
    if (!team) return;
    const newSession: AuthSession = { role: 'member', teamId: team.id, userName: memberName };
    this.session.set(newSession);
    try { localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(newSession)); } catch { /* ignore */ }
    recordLoginAudit(team.id, team.name, memberName, 'Misionero', `Inicio de sesión de misionero en ${team.name}`);
    this.activeTeamId.set(team.id); this.activeView.set('general'); this.isAdminPreview.set(false);
    serviceBus.publish('auth:login', { role: 'team', teamId: team.id });
    this.toastService.toast.success(`Bienvenido(a) ${memberName} (Misionero)`, 'Sesión Iniciada');
  }

  handleLogout(): void {
    this.session.set(null); this.isAdminPreview.set(false);
    try { localStorage.removeItem(STORAGE_KEY_AUTH); localStorage.removeItem('misincol_auth_token'); localStorage.removeItem('misincol_backend_role'); localStorage.removeItem('misincol_backend_fullname'); } catch { /* ignore */ }
    serviceBus.publish('auth:logout', undefined);
    this.toastService.toast.info('Has cerrado la sesión correctamente', 'Sesión Finalizada');
  }

  handleInspectTeamFromAdmin(teamId: string, allTeams: TeamSupervisionSummary[]): void {
    this.activeTeamId.set(teamId);
    this.isAdminPreview.set(true);
    this.activeView.set('general');
    const targetTeam = allTeams.find((t) => t.id === teamId || t.slug === teamId);
    this.toastService.toast.info(`Acompañando misión: ${targetTeam?.name || 'Equipo'}`, 'Modo Acompañamiento');
  }

  handleBackToAdmin(): void {
    this.isAdminPreview.set(false);
    this.activeView.set('superadmin');
    this.toastService.toast.info('Regresando al Tablero de Acompañamiento Nacional', 'Acompañamiento');
  }
}
