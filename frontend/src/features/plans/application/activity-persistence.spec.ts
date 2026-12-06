import { describe, it, expect, vi, beforeEach } from 'vitest';
import { applyAddActivity, applyUpdateActivity } from './planActivityActions';
import { INITIAL_PLANS_BY_PHASE } from './mockPlanData';
import { queueActivityMutation, applyMappedEntityId } from './plan-outbox.helper';
import { fetchRemotePlansForTeam } from './plan-remote-sync.helper';
import { httpClient } from '../../../core/http/httpClient';

describe('Auditoría de Guardado de Actividades', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => 'tok'), setItem: vi.fn(), removeItem: vi.fn() });
  });

  it('calcula totalBudget = unitBudget * timesPerYear y encola CREATE/UPDATE correctamente', async () => {
    const base = JSON.parse(JSON.stringify(INITIAL_PLANS_BY_PHASE['investigacion']));
    const added = applyAddActivity(base, 1, {
      state: 'Pendiente', stage: 'Contacto', description: 'Mapeo cultural',
      currentSituation: 'Inicial', essentialArea: 'Investigación', areaLevel: 'Pionera',
      shortTermGoal: 'Meta corta', mediumTermGoal: 'Meta media', longTermGoal: 'Meta larga',
      responsible: 'Hugo', frequency: 'Mensual', timesPerYear: 12,
      startDate: '2026-01-01', endDate: '2026-12-31', totalWeeks: 52, remainingWeeks: 52, unitBudget: 2000,
    });
    const act = added.objectives[0].activities[0];
    expect(act.totalBudget).toBe(24000);

    const enqueued: any[] = [];
    const mockOutbox = { enqueue: vi.fn(async (m) => { enqueued.push(m); }) } as any;
    queueActivityMutation(mockOutbox, 'CREATE', act.id, 'team-pastos', 'investigacion', act);
    expect(enqueued[0].endpoint).toBe('/activities');
    expect(enqueued[0].payload.unitBudget).toBe(2000);
    expect(enqueued[0].payload.timesPerYear).toBe(12);
    expect(enqueued[0].payload.shortTermGoal).toBe('Meta corta');

    const updatedPlan = applyUpdateActivity(added, act.id, { monthlyBudget: { 1: 5000, 2: 3000 } });
    const updatedAct = updatedPlan.objectives[0].activities.find((a) => a.id === act.id)!;
    expect(updatedAct.totalBudget).toBe(24000);

    queueActivityMutation(mockOutbox, 'UPDATE', act.id, 'team-pastos', 'investigacion', { monthlyBudget: { 1: 5000, 2: 3000 } });
    expect(enqueued[1].payload.monthlyBudget).toEqual([5000, 3000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('mantiene fijo totalBudget = unitBudget * timesPerYear al reconciliar desde el backend', async () => {
    vi.spyOn(httpClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/objectives') return [];
      return [{
        id: 'act-1', objectiveId: 'team-pastos-phase-investigacion-obj-1',
        description: 'Mapeo cultural', status: 'Pendiente', responsible: 'Hugo',
        unitBudget: 2000, timesPerYear: 12, totalBudget: 8000, monthlyBudget: [5000, 3000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      }];
    });
    const base = JSON.parse(JSON.stringify(INITIAL_PLANS_BY_PHASE));
    base['investigacion'].objectives = [];
    const synced = await fetchRemotePlansForTeam('team-pastos', base);
    const syncedAct = synced?.['investigacion'].objectives[0].activities[0];
    expect(syncedAct?.totalBudget).toBe(24000);
    expect(syncedAct?.monthlyBudget?.[1]).toBe(5000);

    const mapped = applyMappedEntityId(synced!, 'activity', 'act-1', 'server-uuid-99');
    expect(mapped?.['investigacion'].objectives[0].activities[0].id).toBe('server-uuid-99');
  });
});
