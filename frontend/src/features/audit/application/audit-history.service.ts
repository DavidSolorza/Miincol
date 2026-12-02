import { Injectable, signal, computed } from '@angular/core';
import type { TeamAuditLog } from '../domain/audit.types';
import { getAllStoredAuditLogs } from './auditStorage';
import { fetchRemoteAuditLogs } from './audit-sync.helper';
import { serviceBus } from '../../../core/bus';

@Injectable({ providedIn: 'root' })
export class AuditHistoryService {
  readonly logs = signal<TeamAuditLog[]>(this.loadAllLogs());
  readonly searchTerm = signal('');
  readonly selectedTeamId = signal('ALL');
  readonly selectedActionType = signal<string>('ALL');

  constructor() {
    this.syncFromBackend();
    serviceBus.subscribe('offline:sync_reconcile', () => this.syncFromBackend());
    serviceBus.subscribe('audit:log', () => this.refresh());
  }

  async syncFromBackend(): Promise<void> {
    const remote = await fetchRemoteAuditLogs();
    if (remote.length > 0) {
      const local = this.loadAllLogs();
      const seen = new Set(remote.map((r) => r.id));
      const merged = [...remote, ...local.filter((l) => !seen.has(l.id))];
      this.logs.set(merged.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
    }
  }

  private loadAllLogs(): TeamAuditLog[] {
    return getAllStoredAuditLogs();
  }

  readonly filteredLogs = computed(() => {
    const q = String(this.searchTerm() ?? '').trim().toLowerCase();
    const tid = this.selectedTeamId();
    const act = this.selectedActionType();

    return this.logs().filter((l) => {
      const matchTeam = tid === 'ALL' || l.teamId === tid;
      const matchAct = act === 'ALL' || l.actionType === act;
      const matchSearch =
        !q ||
        String(l.userName ?? '').toLowerCase().includes(q) ||
        String(l.teamName ?? '').toLowerCase().includes(q) ||
        String(l.title ?? '').toLowerCase().includes(q) ||
        String(l.detail ?? '').toLowerCase().includes(q) ||
        String(l.fieldModified ?? '').toLowerCase().includes(q) ||
        String(l.newValue ?? '').toLowerCase().includes(q);

      return matchTeam && matchAct && matchSearch;
    });
  });

  readonly changeLogs = computed(() =>
    this.filteredLogs().filter((l) => l.actionType !== 'login')
  );

  readonly loginLogs = computed(() =>
    this.filteredLogs().filter((l) => l.actionType === 'login')
  );

  readonly totalChangesCount = computed(() =>
    this.logs().filter((l) => l.actionType !== 'login').length
  );

  readonly totalLoginsCount = computed(() =>
    this.logs().filter((l) => l.actionType === 'login').length
  );

  refresh(): void {
    this.logs.set(this.loadAllLogs());
  }
}

