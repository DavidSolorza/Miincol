import { Injectable, signal, computed, inject } from '@angular/core';
import type { TeamAuditLog } from '../domain/audit.types';
import { getAllStoredAuditLogs } from './auditStorage';
import { fetchRemoteAuditLogs, registerAuditOutbox } from './audit-sync.helper';
import { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';
import { serviceBus } from '../../../core/bus';

@Injectable({ providedIn: 'root' })
export class AuditHistoryService {
  private readonly outbox = inject(OutboxQueueService, { optional: true });
  readonly logs = signal<TeamAuditLog[]>(this.loadAllLogs());
  readonly searchTerm = signal('');
  readonly selectedTeamId = signal('ALL');
  readonly selectedActionType = signal<string>('ALL');

  constructor() {
    registerAuditOutbox(this.outbox);
    this.syncFromBackend();
    serviceBus.subscribe('auth:login', () => this.syncFromBackend());
    serviceBus.subscribe('offline:sync_reconcile', () => this.syncFromBackend());
    serviceBus.subscribe('audit:log', () => this.refresh());
  }

  async syncFromBackend(): Promise<void> {
    const remote = await fetchRemoteAuditLogs();
    if (remote.length > 0) {
      this.mergeLogs(remote);
    }
  }

  private mergeLogs(incoming: TeamAuditLog[]): void {
    const current = this.logs();
    const local = this.loadAllLogs();
    const map = new Map<string, TeamAuditLog>();
    [...current, ...local, ...incoming].forEach((item) => {
      if (item?.id) map.set(item.id, item);
    });
    const sorted = Array.from(map.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    this.logs.set(sorted);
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
    this.mergeLogs(this.loadAllLogs());
  }
}

