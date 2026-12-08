import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchRemotePlansForTeam } from './plan-remote-sync.helper';
import { httpClient } from '../../../core/http/httpClient';
import { INITIAL_PLANS_BY_PHASE } from './mockPlanData';

describe('fetchRemotePlansForTeam', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('localStorage', {
      getItem: vi.fn(() => 'fake-token'),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });
  });

  it('conserva actividades con objectiveId sintético cuando existen objetivos remotos', async () => {
    vi.spyOn(httpClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/objectives') {
        return [{ id: 'obj-173000', teamId: 'team-pastos', pillarId: 'investigacion', dynamicPosition: 1, title: 'Obj 1', description: 'Desc' }];
      }
      return [{ id: 'act-uuid-1', objectiveId: 'team-pastos-phase-investigacion-obj-1', description: 'Visita pastoral', status: 'Pendiente', responsible: 'Hugo' }];
    });

    const base = JSON.parse(JSON.stringify(INITIAL_PLANS_BY_PHASE));
    base['investigacion'].objectives = [];
    const result = await fetchRemotePlansForTeam('team-pastos', base);
    expect(result?.['investigacion'].objectives[0].activities).toHaveLength(1);
    expect(result?.['investigacion'].objectives[0].activities[0].description).toBe('Visita pastoral');
  });

  it('reconstruye objetivos y actividades cuando la fase aún no tiene objetivos remotos', async () => {
    vi.spyOn(httpClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/objectives') return [];
      return [{ id: 'act-uuid-2', objectiveId: 'team-pastos-phase-encarnacion-obj-1', description: 'Encuentro comunitario', status: 'En Proceso', responsible: 'Ana' }];
    });

    const base = JSON.parse(JSON.stringify(INITIAL_PLANS_BY_PHASE));
    base['encarnacion'].objectives = [];
    const result = await fetchRemotePlansForTeam('team-pastos', base);
    expect(result?.['encarnacion'].objectives).toHaveLength(1);
    expect(result?.['encarnacion'].objectives[0].activities[0].description).toBe('Encuentro comunitario');
  });
});
