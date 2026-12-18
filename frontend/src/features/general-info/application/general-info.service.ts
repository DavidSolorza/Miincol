import { Injectable, signal, computed, inject } from '@angular/core';
import { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';
import type {
  TeamGeneralInfo, TeamMemberContact, GeneralTeamData, FieldMinistryMetrics,
  MinisterialTrainingMetrics, ChurchDevelopmentMetrics, PillarBudgetBreakdown,
} from '../domain/general-info.types';
import { createDefaultGeneralInfo, mergeTeamMembers, type TeamMemberInput } from '../domain/general-info-defaults';
import { archiveYearCycle, backupPdmPlansSnapshot } from '../domain/general-info-history.helper';
import { createCleanCycleState } from '../domain/general-info-reset.helper';
import { syncGlobalMinisterialYear, getStoredGlobalYear } from '../domain/general-info-year.helper';
import { computePillarBudgetsFromPlans } from '../domain/general-pillar-budget.helper';
import { syncGeneralInfoToBackend, fetchRemoteGeneralInfo, resyncAndMergeGeneralInfo } from './general-info-sync.helper';
import { serviceBus } from '../../../core/bus';

const STORAGE_PREFIX = 'misincol_general_info_v3_';
const GLOBAL_YEAR_KEY = 'misincol_global_ministerial_year';

@Injectable({ providedIn: 'root' })
export class GeneralInfoService {
  private readonly outbox = inject(OutboxQueueService, { optional: true });
  readonly activeGlobalYear = signal<number>(getStoredGlobalYear(GLOBAL_YEAR_KEY));
  readonly currentInfo = signal<TeamGeneralInfo>(this.createInitialInfo());
  private syncTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    const refresh = () => this.refreshDynamicBudget();
    const pull = () => { refresh(); this.pullRemoteInfo(this.currentInfo().teamId); };
    serviceBus.subscribe('pdm:plan_persisted', refresh); serviceBus.subscribe('activity:created', refresh);
    serviceBus.subscribe('activity:updated', refresh); serviceBus.subscribe('activity:deleted', refresh);
    serviceBus.subscribe('offline:sync_reconcile', pull); serviceBus.subscribe('auth:login', pull);
  }

  private refreshDynamicBudget(): void {
    const tid = this.currentInfo().teamId;
    if (!tid || tid === 'nacional') return;
    const dynamicBudget = computePillarBudgetsFromPlans(tid);
    this.currentInfo.update((prev) => {
      const exec = dynamicBudget.executedTotalBudget || prev.budgetBreakdown.executedTotalBudget || 0;
      const next = { ...prev, budgetBreakdown: { ...dynamicBudget, executedTotalBudget: exec } };
      this.persist(tid, next);
      return next;
    });
  }

  private createInitialInfo(): TeamGeneralInfo { const info = createDefaultGeneralInfo('nacional'); info.teamData.year = this.activeGlobalYear(); return info; }

  readonly totalBudget = computed(() => {
    const b = this.currentInfo().budgetBreakdown;
    return b.investigacionBudget + b.encarnacionBudget + b.evangelizacionBudget + b.entrenamientoBudget + b.autocuidadoBudget;
  });

  readonly budgetExecutionPercentage = computed(() => {
    const tot = this.totalBudget(), exec = this.currentInfo().budgetBreakdown.executedTotalBudget || 0;
    return tot > 0 ? Math.min(100, Math.round((exec / tot) * 100)) : 0;
  });

  loadTeamInfo(teamId: string, teamName?: string, leader?: string, teamMembers?: TeamMemberInput[], teamMeta?: { territory?: string; leaderEmail?: string; population?: string }): void {
    const key = `${STORAGE_PREFIX}${teamId}`, dynamicBudget = computePillarBudgetsFromPlans(teamId);
    let initial: TeamGeneralInfo;
    try {
      const saved = localStorage.getItem(key);
      initial = saved ? (JSON.parse(saved) as TeamGeneralInfo) : createDefaultGeneralInfo(teamId, teamName, leader, teamMembers, teamMeta);
      if (!initial.annualMetricsHistory) initial.annualMetricsHistory = createDefaultGeneralInfo(teamId, teamName, leader, teamMembers, teamMeta).annualMetricsHistory;
      if (!initial.teamData?.year) initial.teamData.year = this.activeGlobalYear();
      const staleTerritory = initial.teamData.territory === 'Cumbal, Nariño' && !teamId.includes('pastos');
      initial.teamData = {
        ...initial.teamData, territory: (staleTerritory || !initial.teamData.territory) && teamMeta?.territory ? teamMeta.territory : initial.teamData.territory,
        leaderEmail: initial.teamData.leaderEmail || teamMeta?.leaderEmail,
        population: (initial.teamData.population === '120.000' && !teamId.includes('pastos') && teamMeta?.population) ? teamMeta.population : initial.teamData.population,
        teamLeader: leader || initial.teamData.teamLeader, members: mergeTeamMembers(initial.teamData?.members, leader || initial.teamData?.teamLeader || 'Líder', teamMembers),
      };
    } catch { initial = createDefaultGeneralInfo(teamId, teamName, leader, teamMembers, teamMeta); initial.teamData.year = this.activeGlobalYear(); }
    initial.budgetBreakdown = dynamicBudget;
    this.currentInfo.set(initial);
    this.persist(teamId, initial);
    const hasLocal = typeof localStorage !== 'undefined' && !!localStorage.getItem(key);
    resyncAndMergeGeneralInfo(teamId, initial, hasLocal, null);
    this.pullRemoteInfo(teamId, hasLocal);
  }

  private pullRemoteInfo(teamId: string, hasLocal = true): void {
    if (!teamId || teamId === 'nacional' || this.syncTimer) return;
    fetchRemoteGeneralInfo(teamId, this.activeGlobalYear()).then((r) => {
      if (r && this.currentInfo().teamId === teamId && !this.syncTimer) {
        const merged = resyncAndMergeGeneralInfo(teamId, this.currentInfo(), hasLocal, r);
        if (merged) this.updateAndPersist({ ...merged, budgetBreakdown: computePillarBudgetsFromPlans(teamId) }, false);
      }
    }).catch(() => {});
  }

  updateTeamData(data: Partial<GeneralTeamData>): void { this.updateAndPersist({ teamData: { ...this.currentInfo().teamData, ...data } }); }
  updateFieldMetrics(metrics: Partial<FieldMinistryMetrics>): void { this.updateAndPersist({ fieldMetrics: { ...this.currentInfo().fieldMetrics, ...metrics } }); }
  updateMinisterialTraining(training: Partial<MinisterialTrainingMetrics>): void { this.updateAndPersist({ ministerialTraining: { ...this.currentInfo().ministerialTraining, ...training } }); }
  updateChurchDevelopment(dev: Partial<ChurchDevelopmentMetrics>): void { this.updateAndPersist({ churchDevelopment: { ...this.currentInfo().churchDevelopment, ...dev } }); }
  updateEssentials(essentials: string[]): void { this.updateAndPersist({ essentialsToDevelop: essentials }); }
  updateBudgetBreakdown(budget: Partial<PillarBudgetBreakdown>): void { this.updateAndPersist({ budgetBreakdown: { ...this.currentInfo().budgetBreakdown, ...budget } }); }

  setActiveYear(year: number): void {
    this.activeGlobalYear.set(year);
    try { localStorage.setItem(GLOBAL_YEAR_KEY, year.toString()); } catch { /* ignore */ }
    this.updateAndPersist({ teamData: { ...this.currentInfo().teamData, year, isYearClosed: false } });
    serviceBus.publish('ui:toast', { title: `Año Ministerial Ajustado a ${year}`, message: `El ciclo activo de la misión ahora es ${year}.`, type: 'info', duration: 3000 });
  }

  setGlobalActiveYear(year: number): void {
    this.activeGlobalYear.set(year);
    try { localStorage.setItem(GLOBAL_YEAR_KEY, year.toString()); } catch { /* ignore */ }
    syncGlobalMinisterialYear(STORAGE_PREFIX, year); this.setActiveYear(year);
  }

  closeYear(): void {
    const cur = this.currentInfo();
    const history = archiveYearCycle(cur);
    backupPdmPlansSnapshot(cur.teamId, cur.teamData.year);
    this.updateAndPersist({ teamData: { ...cur.teamData, isYearClosed: true }, annualMetricsHistory: history });
    serviceBus.publish('ui:toast', { title: `Año ${cur.teamData.year} Cerrado`, message: 'Datos y planes archivados exitosamente.', type: 'success', duration: 3000 });
  }

  startNewYear(nextYear: number): void {
    const cur = this.currentInfo();
    const history = archiveYearCycle(cur);
    backupPdmPlansSnapshot(cur.teamId, cur.teamData.year);
    const cleanState = createCleanCycleState(nextYear, cur);
    this.updateAndPersist({ ...cleanState, annualMetricsHistory: history });
    serviceBus.publish('cycle:year_changed', { teamId: cur.teamId, closingYear: cur.teamData.year, nextYear });
    serviceBus.publish('ui:toast', { title: `Ciclo ${nextYear} Inicializado`, message: 'Período limpio listo para nueva planificación.', type: 'success', duration: 3000 });
  }

  addMember(member: Omit<TeamMemberContact, 'id'>): void { this.updateTeamData({ members: [...this.currentInfo().teamData.members, { ...member, id: `m_${Date.now()}` }] }); }
  removeMember(memberId: string): void { this.updateTeamData({ members: this.currentInfo().teamData.members.filter((m) => m.id !== memberId) }); }

  saveCurrentInfo(): void {
    const cur = this.currentInfo();
    this.persist(cur.teamId, cur);
    syncGeneralInfoToBackend(cur, this.outbox || undefined).catch(() => {});
  }

  private updateAndPersist(partial: Partial<TeamGeneralInfo>, syncRemote = true): void {
    this.currentInfo.update((prev) => {
      const next = { ...prev, ...partial, updatedAt: new Date().toISOString() };
      this.persist(prev.teamId, next);
      if (syncRemote) {
        if (this.syncTimer) clearTimeout(this.syncTimer);
        this.syncTimer = setTimeout(() => { this.syncTimer = null; syncGeneralInfoToBackend(this.currentInfo(), this.outbox || undefined).catch(() => {}); }, 600);
      }
      return next;
    });
  }

  private persist(teamId: string, info: TeamGeneralInfo): void { try { localStorage.setItem(`${STORAGE_PREFIX}${teamId}`, JSON.stringify(info)); } catch { /* ignore */ } }
}
