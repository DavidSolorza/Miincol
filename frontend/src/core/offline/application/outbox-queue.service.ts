import { Injectable, inject, signal } from '@angular/core';
import { IndexedDbService } from '../infrastructure/indexed-db.service';
import type { OutboxMutation } from '../domain/offline.types';
import { serviceBus } from '../../bus';

@Injectable({ providedIn: 'root' })
export class OutboxQueueService {
  private readonly db = inject(IndexedDbService);
  readonly pendingCount = signal<number>(0);

  constructor() {
    this.refreshPendingCount();
  }

  async enqueue(data: {
    entityType: OutboxMutation['entityType'];
    entityId: string;
    action: OutboxMutation['action'];
    endpoint: string;
    method: OutboxMutation['method'];
    payload: Record<string, unknown>;
  }): Promise<OutboxMutation> {
    if (!data.endpoint || data.endpoint.endsWith('/')) {
      throw new Error(`Endpoint inválido para Outbox: ${data.endpoint}`);
    }
    const mutation: OutboxMutation = {
      id: `outbox-${crypto.randomUUID()}`,
      entityType: data.entityType,
      entityId: data.entityId,
      action: data.action,
      endpoint: data.endpoint,
      method: data.method,
      payload: data.payload,
      clientCreatedAt: new Date().toISOString(),
      attempts: 0,
      status: 'pending',
    };

    await this.db.put('outbox', mutation);
    await this.refreshPendingCount();
    serviceBus.publish('outbox:enqueued', { entityType: data.entityType, entityId: data.entityId });
    return mutation;
  }

  async getPending(): Promise<OutboxMutation[]> {
    try {
      const all = await this.db.getAll<OutboxMutation>('outbox');
      return all
        .filter((m) => m.status === 'pending' || (m.status === 'failed' && m.attempts < 3))
        .sort((a, b) => new Date(a.clientCreatedAt).getTime() - new Date(b.clientCreatedAt).getTime());
    } catch {
      return [];
    }
  }

  async markSyncing(id: string): Promise<void> {
    const mutation = await this.db.get<OutboxMutation>('outbox', id);
    if (!mutation) return;
    mutation.status = 'syncing';
    mutation.lastAttemptAt = new Date().toISOString();
    await this.db.put('outbox', mutation);
  }

  async markSuccess(id: string): Promise<void> {
    await this.db.delete('outbox', id);
    await this.refreshPendingCount();
  }

  async markFailed(id: string, error: string, isPermanent = false): Promise<void> {
    const mutation = await this.db.get<OutboxMutation>('outbox', id);
    if (!mutation) return;
    mutation.attempts += 1;
    mutation.errorMessage = error;
    mutation.lastAttemptAt = new Date().toISOString();
    mutation.status = (isPermanent || mutation.attempts >= 3) ? 'dead_letter' : 'failed';
    await this.db.put('outbox', mutation);
    await this.refreshPendingCount();
  }

  async refreshPendingCount(): Promise<number> {
    try {
      const pending = await this.getPending();
      this.pendingCount.set(pending.length);
      return pending.length;
    } catch {
      this.pendingCount.set(0);
      return 0;
    }
  }

  async getPendingEntityIds(entityType: OutboxMutation['entityType']): Promise<Set<string>> {
    try {
      const pending = await this.getPending();
      return new Set(pending.filter((m) => m.entityType === entityType).map((m) => m.entityId));
    } catch {
      return new Set();
    }
  }

  async remapEntityId(localId: string, remoteId: string): Promise<void> {
    if (!localId || !remoteId || localId === remoteId) return;
    const pending = await this.getPending();
    for (const m of pending) {
      let changed = false;
      if (m.entityId === localId) { m.entityId = remoteId; changed = true; }
      if (m.endpoint.includes(localId)) { m.endpoint = m.endpoint.replace(localId, remoteId); changed = true; }
      if (m.payload && m.payload['objectiveId'] === localId) { m.payload = { ...m.payload, objectiveId: remoteId }; changed = true; }
      if (changed) await this.db.put('outbox', m);
    }
  }

  async requeueFailedMutations(): Promise<number> {
    try {
      const all = await this.db.getAll<OutboxMutation>('outbox');
      let count = 0;
      for (const m of all) {
        if ((m.status === 'failed' || m.status === 'dead_letter') && m.action !== 'DELETE') {
          m.status = 'pending';
          m.attempts = 0;
          await this.db.put('outbox', m);
          count++;
        }
      }
      if (count > 0) await this.refreshPendingCount();
      return count;
    } catch { return 0; }
  }
}

