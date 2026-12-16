import { Injectable, inject, signal } from '@angular/core';
import { OutboxQueueService } from './outbox-queue.service';
import { NetworkStatusService } from './network-status.service';
import { RealtimeSocketService } from '../../realtime/realtime-socket.service';
import { httpClient } from '../../http/httpClient';
import { serviceBus } from '../../bus';
import { AppLogger } from '../../errors/app-logger';
import type { OutboxMutation } from '../domain/offline.types';

@Injectable({ providedIn: 'root' })
export class SyncCoordinatorService {
  private readonly outbox = inject(OutboxQueueService);
  private readonly network = inject(NetworkStatusService);
  private readonly realtime = inject(RealtimeSocketService, { optional: true });

  readonly isSyncing = signal<boolean>(false);
  readonly lastSyncAt = signal<string | null>(null);
  private syncQueuedDuringRun = false;
  private reconcileTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingSyncedCount = 0;

  constructor() {
    this.initAutoSync();
  }

  private initAutoSync(): void {
    if (typeof window === 'undefined') return;

    this.outbox.requeueFailedMutations?.().then((n) => {
      if (n > 0 && this.network.isOnline()) this.syncNow().catch(() => {});
    }).catch(() => {});

    window.addEventListener('online', async () => {
      const reachable = await this.network.checkServerHealth();
      if (reachable) {
        await this.outbox.requeueFailedMutations?.();
        this.syncNow().catch(() => {});
      }
    });

    const scheduleSync = () => {
      if (!this.network.isOnline()) return;
      if (this.isSyncing()) { this.syncQueuedDuringRun = true; return; }
      setTimeout(() => this.syncNow().catch(() => {}), 150);
    };
    serviceBus.subscribe('pdm:plan_persisted', scheduleSync);
    serviceBus.subscribe('outbox:enqueued', scheduleSync);
    serviceBus.subscribe('auth:login', () => { this.syncNow().catch(() => {}); });

    window.addEventListener('focus', () => this.triggerLivePull());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.triggerLivePull();
    });

    setInterval(() => {
      if (!this.network.isOnline() || this.isSyncing()) return;
      if (this.outbox.pendingCount() > 0) {
        this.syncNow().catch(() => {});
      } else if (typeof document !== 'undefined' && document.visibilityState === 'visible' && !this.realtime?.isConnected()) {
        this.triggerLivePull();
      }
    }, 4000);
  }

  private triggerLivePull(): void {
    if (!this.network.isOnline() || this.isSyncing()) return;
    if (typeof localStorage !== 'undefined' && !localStorage.getItem('misincol_auth_token')) return;
    this.scheduleReconcile(0);
  }

  private scheduleReconcile(syncedCount: number): void {
    this.pendingSyncedCount = Math.max(this.pendingSyncedCount, syncedCount);
    if (this.reconcileTimer) clearTimeout(this.reconcileTimer);
    this.reconcileTimer = setTimeout(() => {
      const count = this.pendingSyncedCount;
      this.pendingSyncedCount = 0;
      this.reconcileTimer = null;
      serviceBus.publish('offline:sync_reconcile', { timestamp: new Date().toISOString(), syncedCount: count });
    }, 500);
  }

  async syncNow(): Promise<number> {
    if (this.isSyncing() || !this.network.isOnline()) return 0;
    if (typeof localStorage !== 'undefined' && !localStorage.getItem('misincol_auth_token')) return 0;
    this.isSyncing.set(true);

    let syncedCount = 0;
    try {
      const pending = await this.outbox.getPending();
      for (const mutation of pending) {
        const result = await this.dispatchMutation(mutation);
        if (result === 'SUCCESS') {
          syncedCount++;
        } else if (result === 'DEAD_LETTER') {
          continue;
        } else {
          break; // Detener lote para preservar orden FIFO si hay fallo de red
        }
      }

      if (syncedCount > 0) {
        this.lastSyncAt.set(new Date().toISOString());
        serviceBus.publish('ui:toast', {
          title: 'Sincronización Completada',
          message: `${syncedCount} cambio(s) enviados exitosamente al servidor.`,
          type: 'success',
        });
      }
      this.scheduleReconcile(syncedCount);
    } finally {
      this.isSyncing.set(false);
      if (this.syncQueuedDuringRun && this.network.isOnline()) {
        this.syncQueuedDuringRun = false;
        setTimeout(() => this.syncNow().catch(() => {}), 100);
      }
    }
    return syncedCount;
  }

  private async dispatchMutation(mutation: OutboxMutation): Promise<'SUCCESS' | 'DEAD_LETTER' | 'NETWORK_ERROR'> {
    await this.outbox.markSyncing(mutation.id);
    try {
      if (mutation.method === 'POST') {
        const res = await httpClient.post<{ id?: string }>(mutation.endpoint, mutation.payload);
        if (mutation.action === 'CREATE' && res?.id && res.id !== mutation.entityId) {
          await this.outbox.remapEntityId?.(mutation.entityId, res.id);
          serviceBus.publish('offline:entity_id_mapped', { entityType: mutation.entityType, localId: mutation.entityId, remoteId: res.id });
        }
      } else if (mutation.method === 'PATCH') await httpClient.patch(mutation.endpoint, mutation.payload);
      else if (mutation.method === 'PUT') await httpClient.put(mutation.endpoint, mutation.payload);
      else if (mutation.method === 'DELETE') await httpClient.delete(mutation.endpoint);
      await this.outbox.markSuccess(mutation.id);
      return 'SUCCESS';
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error de sincronización';
      const statusCode = (err as Record<string, unknown>)?.statusCode || (err as Record<string, unknown>)?.status;
      const isPermanent = typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500 && statusCode !== 401 && statusCode !== 408 && statusCode !== 429;
      AppLogger.logOperationalError('Sincronización Outbox', message, 'Verificar conectividad o datos en outbox', { mutationId: mutation.id, endpoint: mutation.endpoint });
      if (isPermanent) {
        await this.outbox.markFailed(mutation.id, message, true);
        serviceBus.publish('ui:toast', { title: 'Error al Guardar en Servidor', message: `No se pudo guardar (${mutation.endpoint}): ${message}`, type: 'error' });
      } else {
        await this.outbox.markFailed(mutation.id, message);
      }
      return isPermanent ? 'DEAD_LETTER' : 'NETWORK_ERROR';
    }
  }
}
