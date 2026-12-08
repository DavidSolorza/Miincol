import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mergeRemoteWithLocalPlans, pushUnsyncedLocalPlans } from './plan-local-recovery.helper';
import { INITIAL_PLANS_BY_PHASE } from './mockPlanData';

describe('plan-local-recovery.helper (Resincronización No Destructiva)', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', {
      getItem: vi.fn((k: string) => store[k] ?? null),
      setItem: vi.fn((k: string, v: string) => { store[k] = v; }),
      removeItem: vi.fn((k: string) => { delete store[k]; }),
    });
  });

  it('mergeRemoteWithLocalPlans nunca elimina actividades ni objetivos locales que faltan en el servidor', () => {
    const remote = JSON.parse(JSON.stringify(INITIAL_PLANS_BY_PHASE));
    remote['investigacion'].objectives = [{ number: 1, title: 'Obj 1', description: '', activities: [] }];

    const local = JSON.parse(JSON.stringify(INITIAL_PLANS_BY_PHASE));
    local['investigacion'].objectives = [{
      number: 1, title: 'Obj 1', description: '',
      activities: [{ id: 'act-local-1', objectiveNumber: 1, description: 'Actividad guardada en PC', responsible: 'Hugo', stage: 'Contacto', state: 'Pendiente', totalBudget: 1000, unitBudget: 1000, timesPerYear: 1, frequency: 'Anual', startDate: '2026-01-01', endDate: '2026-12-31', totalWeeks: 52, remainingWeeks: 52, currentSituation: '', mediumTermGoal: '', longTermGoal: '' }],
    }];

    const merged = mergeRemoteWithLocalPlans(remote, local);
    expect(merged['investigacion'].objectives[0].activities).toHaveLength(1);
    expect(merged['investigacion'].objectives[0].activities[0].description).toBe('Actividad guardada en PC');
  });

  it('pushUnsyncedLocalPlans encola actividades locales faltantes sin duplicar las ya sincronizadas', async () => {
    const local = JSON.parse(JSON.stringify(INITIAL_PLANS_BY_PHASE));
    Object.keys(local).forEach((k) => { local[k].objectives = []; });
    local['investigacion'].objectives = [{
      number: 1, title: 'Objetivo Local', description: 'Desc',
      activities: [
        { id: 'act-1', objectiveNumber: 1, description: 'Ya en servidor', responsible: 'Ana', stage: 'Contacto', state: 'Pendiente', totalBudget: 0, unitBudget: 0, timesPerYear: 1, frequency: 'Anual', startDate: '2026-01-01', endDate: '2026-12-31', totalWeeks: 52, remainingWeeks: 52, currentSituation: '', mediumTermGoal: '', longTermGoal: '' },
        { id: 'act-2', objectiveNumber: 1, description: 'Solo en PC del usuario', responsible: 'Hugo', stage: 'Contacto', state: 'Pendiente', totalBudget: 5000, unitBudget: 5000, timesPerYear: 1, frequency: 'Anual', startDate: '2026-01-01', endDate: '2026-12-31', totalWeeks: 52, remainingWeeks: 52, currentSituation: '', mediumTermGoal: '', longTermGoal: '' },
      ],
    }];
    const enqueued: any[] = [];
    const mockOutbox = {
      getPendingEntityIds: vi.fn(async () => new Set<string>()),
      enqueue: vi.fn(async (m: any) => { enqueued.push(m); }),
    } as any;

    const count = await pushUnsyncedLocalPlans('team-pastos', local, mockOutbox, [], [
      { id: 'act-1', objectiveId: 'obj-1', description: 'Ya en servidor', status: 'Pendiente', responsible: 'Ana' },
    ]);
    expect(count).toBe(2); // 1 objetivo local + 1 actividad local faltante
    expect(enqueued.some((e) => e.endpoint === '/activities' && e.payload.description === 'Solo en PC del usuario')).toBe(true);
    expect(enqueued.some((e) => e.payload.description === 'Ya en servidor')).toBe(false);
  });
});
