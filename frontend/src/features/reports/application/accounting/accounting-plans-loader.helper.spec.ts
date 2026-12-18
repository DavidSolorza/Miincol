import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { httpClient } from '../../../../core/http/httpClient';
import { loadPlansByTeamForAccounting } from './accounting-plans-loader.helper';
import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';

function makeTeam(id: string, name: string): TeamSupervisionSummary {
  return {
    id, name, ethnicity: name, region: 'Colombia', department: 'Colombia',
    leader: 'Líder', leaderPhone: '', membersCount: 1, members: ['Líder'],
    currentPhaseId: 'investigacion', currentPhaseName: '1. Investigación', progressPercentage: 0,
    totalBudget: 0, executedBudget: 0, totalActivities: 0, completedActivities: 0,
    inProgressActivities: 0, pendingActivities: 0, themeColor: '#8B251E',
    activeInitiatives: [], healthStatus: 'Optimo', lastUpdate: 'Hoy',
  };
}

describe('loadPlansByTeamForAccounting', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('misincol_auth_token', 'test-token');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mapea objetivos y actividades de todos los equipos usando pillarId, essentialArea y normId', async () => {
    vi.spyOn(httpClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/objectives') {
        return [
          { id: 'obj-1', teamId: 'pastos', pillarId: 'evangelizacion', dynamicPosition: 1, title: 'Obj Pastos' },
          { id: 'obj-2', teamId: 'team-nukak', essentialArea: 'Encarnación y Convivencia', dynamicPosition: 1, title: 'Obj Nukak' },
        ];
      }
      if (url === '/activities') {
        return [
          { id: 'act-1', objectiveId: 'obj-1', description: 'Act Pastos', unitBudget: 650000, timesPerYear: 1, status: 'Pendiente' },
          { id: 'act-2', objectiveId: 'obj-2', description: 'Act Nukak', unitBudget: 500000, timesPerYear: 1, status: 'En Proceso' },
        ];
      }
      return [];
    });

    const teams = [makeTeam('team-pastos', 'E-Pastos'), makeTeam('team-nukak', 'Nukak')];
    const plansByTeam = await loadPlansByTeamForAccounting(teams);

    expect(plansByTeam['team-pastos']['evangelizacion'].objectives.length).toBe(1);
    expect(plansByTeam['team-pastos']['evangelizacion'].objectives[0].activities[0].totalBudget).toBe(650000);
    expect(plansByTeam['team-nukak']['encarnacion'].objectives.length).toBe(1);
    expect(plansByTeam['team-nukak']['encarnacion'].objectives[0].activities[0].totalBudget).toBe(500000);
  });
});
