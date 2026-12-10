import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createEnvironmentInjector, runInInjectionContext } from '@angular/core';
import { OutboxQueueService } from './outbox-queue.service';
import { SyncCoordinatorService } from './sync-coordinator.service';
import { NetworkStatusService } from './network-status.service';
import { IndexedDbService } from '../infrastructure/indexed-db.service';
import { httpClient } from '../../http/httpClient';
import { syncGeneralInfoToBackend } from '../../../features/general-info/application/general-info-sync.helper';
import { createDefaultGeneralInfo } from '../../../features/general-info/domain/general-info-defaults';
import { queueActivityMutation, queueObjectiveMutation } from '../../../features/plans/application/plan-outbox.helper';
import type { OutboxMutation } from '../domain/offline.types';

describe('Sincronización Completa de las 5 Tablas (Local <-> Servidor)', () => {
  let store: Map<string, OutboxMutation>;
  let outbox: OutboxQueueService;
  let network: { isOnline: ReturnType<typeof vi.fn>; checkServerHealth: ReturnType<typeof vi.fn> };
  let coordinator: SyncCoordinatorService;

  beforeEach(() => {
    vi.restoreAllMocks();
    store = new Map();
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => 'tok'), setItem: vi.fn(), removeItem: vi.fn() });
    const mockDb = {
      put: vi.fn(async (_s: string, item: OutboxMutation) => { store.set(item.id, item); }),
      get: vi.fn(async (_s: string, id: string) => store.get(id)),
      getAll: vi.fn(async () => Array.from(store.values())),
      delete: vi.fn(async (_s: string, id: string) => { store.delete(id); }),
    };
    network = { isOnline: vi.fn(() => true), checkServerHealth: vi.fn(async () => true) };
    const injector = createEnvironmentInjector([
      { provide: IndexedDbService, useValue: mockDb },
      { provide: NetworkStatusService, useValue: network },
      OutboxQueueService, SyncCoordinatorService,
    ], null as any);
    outbox = runInInjectionContext(injector, () => injector.get(OutboxQueueService));
    coordinator = runInInjectionContext(injector, () => injector.get(SyncCoordinatorService));
  });

  it('Prueba 1 (Tabla teams): guarda offline con conexión 0 y sube al reconectar', async () => {
    network.isOnline.mockReturnValue(false);
    await outbox.enqueue({ entityType: 'team', entityId: 'team-1', action: 'UPDATE', endpoint: '/teams/team-1', method: 'PUT', payload: { name: 'Misión 1' } });
    expect(await coordinator.syncNow()).toBe(0);
    expect(store.size).toBe(1);

    network.isOnline.mockReturnValue(true);
    vi.spyOn(httpClient, 'put').mockResolvedValue({ ok: true });
    expect(await coordinator.syncNow()).toBe(1);
    expect(store.size).toBe(0);
  });

  it('Prueba 2 (Tabla objectives): crea objetivo offline, mapea ID real del servidor y limpia cola', async () => {
    queueObjectiveMutation(outbox, 'CREATE', 1, 'team-pastos', 'investigacion', { title: 'Obj 1', description: 'Desc' });
    await vi.waitFor(() => expect(store.size).toBe(1));
    vi.spyOn(httpClient, 'post').mockResolvedValue({ id: 'obj-srv-99' });
    expect(await coordinator.syncNow()).toBe(1);
    expect(store.size).toBe(0);
  });

  it('Prueba 3 (Tabla activities): crea actividad y luego la edita offline -> PUT usa el ID real del servidor', async () => {
    queueActivityMutation(outbox, 'CREATE', 'act-local-1', 'team-pastos', 'investigacion', { description: 'Act', unitBudget: 1000, timesPerYear: 2, responsible: 'Hugo' });
    queueActivityMutation(outbox, 'UPDATE', 'act-local-1', 'team-pastos', 'investigacion', { monthlyBudget: { 1: 500 } });
    await vi.waitFor(() => expect(store.size).toBe(2));

    vi.spyOn(httpClient, 'post').mockResolvedValue({ id: 'act-srv-77' });
    const putSpy = vi.spyOn(httpClient, 'put').mockResolvedValue({ ok: true });
    expect(await coordinator.syncNow()).toBe(2);
    expect(putSpy).toHaveBeenCalledWith('/activities/act-srv-77', expect.objectContaining({ monthlyBudget: [500, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }));
    expect(store.size).toBe(0);
  });

  it('Prueba 4 (Tabla reports - Informe General): encola offline si falla la red y sube al volver conexión', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue([]);
    vi.spyOn(httpClient, 'post').mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ id: 'rep-1' });
    vi.spyOn(httpClient, 'patch').mockResolvedValue({});
    const info = createDefaultGeneralInfo('team-pastos');
    await syncGeneralInfoToBackend(info, outbox);
    expect(store.size).toBe(1);

    expect(await coordinator.syncNow()).toBe(1);
    expect(store.size).toBe(0);
  });

  it('Prueba 5 (Tabla users / security): recupera mutaciones dead_letter/failed y las sincroniza al servidor', async () => {
    const m = await outbox.enqueue({ entityType: 'user', entityId: 'security-matrix', action: 'UPDATE', endpoint: '/security/matrix', method: 'PUT', payload: { matrix: {} } });
    await outbox.markFailed(m.id, 'Timeout', true);
    expect(await outbox.requeueFailedMutations()).toBe(1);

    vi.spyOn(httpClient, 'put').mockResolvedValue({ ok: true });
    expect(await coordinator.syncNow()).toBe(1);
    expect(store.size).toBe(0);
  });
});
