import { Injectable, signal, computed, effect, inject } from '@angular/core';
import type { TeamSupervisionSummary, TeamHealthStatus, CreateTeamDto } from '../domain/admin.types';
import type { PhaseType } from '../../plans/domain/plan.types';
import { calculateNationalKpis } from './adminKpiCalculations';
import { getTeamPhaseMetrics, PHASE_NAMES_MAP, createCustomPlanForTeam } from '../../plans/application/teamPhaseMetrics';
import { SecurityUsersService } from '../../security/application/security-users.service';
import { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';
import { syncTeamCreatedToBackend, syncTeamUpdatedToBackend, syncTeamDeletedToBackend } from './admin-teams-sync.helper';
import { mergeBackendTeams, sanitizeLoadedStorageTeams } from './admin-teams-deduplication.helper';
import { enrichTeamsWithRemoteActivities } from './admin-remote-metrics.helper';
import type { RemoteObjective, RemoteActivity } from '../../plans/application/plan-remote-sync.helper';
import { httpClient } from '../../../core/http/httpClient';
import { INITIAL_NATIONAL_TEAMS } from './initialTeams';
import { serviceBus } from '../../../core/bus';
import { appendAuditLog } from '../../audit/application/auditStorage';
import { fetchRemoteAuditLogs, cacheRemoteAuditLogsByTeam } from '../../audit/application/audit-sync.helper';

const STORAGE_KEY = 'misincol_admin_teams';

@Injectable({ providedIn: 'root' })
export class AdminDashboardService {
  private readonly securityUsersSvc = inject(SecurityUsersService);
  private readonly outbox = inject(OutboxQueueService, { optional: true });
  readonly allTeams = signal<TeamSupervisionSummary[]>(this.loadInitialTeams());
  readonly searchTerm = signal('');
  readonly phaseFilter = signal<string>('ALL');
  readonly statusFilter = signal<string>('ALL');
  readonly departmentFilter = signal<string>('ALL');

  readonly teams = computed(() => {
    const s = this.searchTerm().trim().toLowerCase(), pf = this.phaseFilter(), sf = this.statusFilter(), df = this.departmentFilter();
    return this.allTeams().filter((t) => {
      const matchSearch = !s || (t.name || '').toLowerCase().includes(s) || (t.leader || '').toLowerCase().includes(s) ||
        (t.ethnicity || '').toLowerCase().includes(s) || (t.region || '').toLowerCase().includes(s) || (t.department || '').toLowerCase().includes(s) ||
        (t.leaderEmail || '').toLowerCase().includes(s) || (t.slug || '').toLowerCase().includes(s) || (t.members || []).some((m) => String(typeof m === 'string' ? m : ((m as any)?.fullName || '')).toLowerCase().includes(s));
      return matchSearch && (pf === 'ALL' || t.currentPhaseId === pf) && (sf === 'ALL' || t.healthStatus === sf) && (df === 'ALL' || (t.department || '').toLowerCase().includes(df.toLowerCase()));
    });
  });

  readonly nationalKpis = computed(() => calculateNationalKpis(this.allTeams()));

  constructor() {
    effect(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.allTeams())); }
      catch (e) { console.warn('Error al persistir equipos:', e); }
    });
    serviceBus.subscribe('offline:sync_reconcile', () => { this.syncFromBackend(); });
    serviceBus.subscribe('auth:login', () => { this.syncFromBackend(); });
    serviceBus.subscribe('offline:entity_id_mapped', ({ entityType, localId, remoteId }) => {
      if (entityType === 'team') this.allTeams.update((prev) => prev.map((t) => (t.id === localId ? { ...t, id: remoteId, slug: remoteId } : t)));
    });
    this.syncFromBackend();
  }

  public async syncFromBackend(): Promise<void> {
    const hasToken = typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('misincol_auth_token'));
    try {
      const [teams, objs, acts, logs] = await Promise.all([
        httpClient.get<TeamSupervisionSummary[]>('/teams'),
        hasToken ? httpClient.get<RemoteObjective[]>('/objectives').catch(() => [] as RemoteObjective[]) : Promise.resolve([] as RemoteObjective[]),
        hasToken ? httpClient.get<RemoteActivity[]>('/activities').catch(() => [] as RemoteActivity[]) : Promise.resolve([] as RemoteActivity[]),
        hasToken ? fetchRemoteAuditLogs() : Promise.resolve([]),
      ]);
      if (logs.length > 0) cacheRemoteAuditLogsByTeam(logs);
      if (Array.isArray(teams)) {
        const pending = this.outbox ? await this.outbox.getPendingEntityIds('team') : new Set<string>();
        const merged = mergeBackendTeams(teams, this.allTeams(), pending).map((t) => {
          const teamUsers = this.securityUsersSvc.users().filter((u) => u.teamId === t.id || (t.slug && u.teamId === t.slug));
          return teamUsers.length > t.membersCount ? { ...t, membersCount: teamUsers.length } : t;
        });
        this.allTeams.set(enrichTeamsWithRemoteActivities(merged, objs || [], acts || []));
      }
    } catch { /* Usar estado local si el backend no responde */ }
  }

  private loadInitialTeams(): TeamSupervisionSummary[] {
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (stored) {
        const parsed: TeamSupervisionSummary[] = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sanitizeLoadedStorageTeams(parsed, INITIAL_NATIONAL_TEAMS);
        }
      }
    } catch { /* ignore */ }
    return INITIAL_NATIONAL_TEAMS.map((t) => ({ ...t, ...getTeamPhaseMetrics(t.id, t.currentPhaseId, t) }));
  }

  handleCreateTeam(dto: CreateTeamDto): TeamSupervisionSummary {
    const slug = dto.slug?.trim() || `team-${dto.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;
    const newTeam: TeamSupervisionSummary = {
      id: slug, slug, name: dto.name, ethnicity: dto.ethnicity, region: dto.region, department: dto.department,
      leader: dto.leader, leaderPhone: dto.leaderPhone, leaderEmail: dto.leaderEmail,
      membersCount: dto.members ? dto.members.length : 1, members: dto.members || [dto.leader],
      membersWithAccounts: dto.membersWithAccounts || [], currentPhaseId: dto.currentPhaseId,
      currentPhaseName: PHASE_NAMES_MAP[dto.currentPhaseId] || '1. Investigación',
      progressPercentage: 0, totalBudget: Number(dto.totalBudget ?? 0), executedBudget: 0,
      totalActivities: 0, completedActivities: 0, inProgressActivities: 0, pendingActivities: 0,
      themeColor: dto.themeColor || '#8B251E', accessPin: dto.accessPin?.trim() || `${slug.replace(/^team-/, '')}2026`,
      healthStatus: dto.healthStatus || 'Optimo', lastUpdate: 'Justo ahora', activeInitiatives: [],
      criticalAlert: dto.criticalAlertMessage ? { type: dto.criticalAlertType || 'Logística', message: dto.criticalAlertMessage, reportedAt: 'Reportada hoy' } : undefined,
    };
    createCustomPlanForTeam(newTeam.id, newTeam);
    this.allTeams.update((prev) => [newTeam, ...prev]);
    this.securityUsersSvc.ensureTeamLeaderAndMembers(newTeam, dto);
    syncTeamCreatedToBackend(newTeam, dto, this.outbox || undefined);
    appendAuditLog(newTeam.id, { teamId: newTeam.id, teamName: newTeam.name, userName: 'Coordinador de Equipos', userRole: 'Coordinador de equipos', actionType: 'team_create', title: 'Nueva Misión Territorial', detail: `Misión ${newTeam.name} (${newTeam.ethnicity}) registrada`, fieldModified: 'Misión Creada', newValue: newTeam.name }, newTeam.leader);
    serviceBus.publish('team:created', { teamId: newTeam.id, name: newTeam.name, leader: newTeam.leader });
    return newTeam;
  }

  handleUpdateTeam(teamId: string, updates: Partial<TeamSupervisionSummary> & Partial<CreateTeamDto>) {
    this.allTeams.update((prev) =>
      prev.map((t) => {
        if (t.id === teamId || t.slug === teamId) {
          const merged = { ...t, ...updates, lastUpdate: 'Justo ahora' };
          if (updates.currentPhaseId) merged.currentPhaseName = PHASE_NAMES_MAP[updates.currentPhaseId] || merged.currentPhaseName;
          if (updates.members) merged.membersCount = updates.members.length;
          this.securityUsersSvc.ensureTeamLeaderAndMembers(merged, updates as CreateTeamDto);
          syncTeamUpdatedToBackend(teamId, updates, this.outbox || undefined);
          serviceBus.publish('team:updated', { teamId, updates: updates as Record<string, unknown> });
          return merged;
        }
        return t;
      })
    );
  }

  handleDeleteTeam(teamId: string) {
    const target = this.allTeams().find((t) => t.id === teamId || t.slug === teamId);
    this.allTeams.update((prev) => prev.filter((t) => t.id !== teamId && t.slug !== teamId));
    if (target) {
      syncTeamDeletedToBackend(target, this.outbox || undefined);
      appendAuditLog(target.id, { teamId: target.id, teamName: target.name, userName: 'Coordinador de Equipos', userRole: 'Coordinador de equipos', actionType: 'team_delete', title: 'Misión Eliminada', detail: `Se dio de baja la misión ${target.name}`, fieldModified: 'Misión Eliminada', previousValue: target.name }, target.leader);
    }
    serviceBus.publish('team:deleted', { teamId });
  }

  handlePhaseChange(id: string, phase: PhaseType) {
    const target = this.allTeams().find((t) => t.id === id || t.slug === id);
    this.handleUpdateTeam(id, { ...getTeamPhaseMetrics(id, phase, target) });
  }

  handleStatusChange(id: string, status: TeamHealthStatus) {
    this.handleUpdateTeam(id, { healthStatus: status });
  }
}
