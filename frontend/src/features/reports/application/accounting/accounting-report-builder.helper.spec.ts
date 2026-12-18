import { describe, it, expect } from 'vitest';
import { buildAccountingGeneralReport, buildAccountingTeamReport } from './accounting-report-builder.helper';
import type { TeamSupervisionSummary } from '../../../admin/domain/admin.types';
import type { PhasePlan } from '../../../plans/domain/plan.types';

function makeTeam(id: string, name: string, totalBudget: number): TeamSupervisionSummary {
  return {
    id, name, ethnicity: 'Pastos', region: 'Nariño', department: 'Nariño',
    leader: 'Hugo Solorza', leaderPhone: '', membersCount: 1, members: ['Hugo Solorza'],
    currentPhaseId: 'investigacion', currentPhaseName: '1. Investigación', progressPercentage: 0,
    totalBudget, executedBudget: 0, totalActivities: 1, completedActivities: 0,
    inProgressActivities: 0, pendingActivities: 1, themeColor: '#8B251E',
    activeInitiatives: [], healthStatus: 'Optimo', lastUpdate: 'Hoy',
  };
}

function makePlan(_teamId: string, acts: Array<{ description: string; totalBudget: number }>): PhasePlan {
  return {
    phaseId: 'evangelizacion', phaseName: '3. Evangelización', teamName: 'E-Pastos', teamLeader: 'Hugo Solorza',
    startDate: '2026-01-01', teamMembers: ['Hugo Solorza'],
    objectives: [{
      number: 1, title: 'Objetivo de prueba válido', description: '', essentialArea: 'Evangelización', areaLevel: 'Local',
      activities: acts.map((a, i) => ({
        id: `act-${i}`, objectiveNumber: 1, description: a.description, stage: 'Contacto', frequency: 'Única',
        timesPerYear: 1, unitBudget: a.totalBudget, totalBudget: a.totalBudget, essentialArea: 'Evangelización',
        responsible: 'Hugo Solorza', currentSituation: '', mediumTermGoal: '', longTermGoal: '',
        startDate: '2026-01-01', endDate: '2026-12-31', totalWeeks: 52, remainingWeeks: 10, state: 'Pendiente',
      })),
    }],
  };
}

describe('accounting-report-builder.helper', () => {
  it('detecta descuadre entre presupuesto asignado y suma de actividades y omite filas huérfanas', () => {
    const team = makeTeam('team-pastos', 'E-Pastos', 1600000);
    const plan = makePlan('team-pastos', [
      { description: 'Actividad válida 1', totalBudget: 650000 },
      { description: '   ', totalBudget: 0 },
    ]);

    const rep = buildAccountingTeamReport(team, { evangelizacion: plan }, team);
    expect(rep.validObjectivesCount).toBe(1);
    expect(rep.validActivitiesCount).toBe(1);
    expect(rep.omittedItemsCount).toBe(1);
    expect(rep.activitiesSum).toBe(650000);
    expect(rep.differenceAssignedVsActivities).toBe(950000);
    expect(rep.status).toBe('CON_OBSERVACIONES');
  });

  it('marca CONCILIADO cuando presupuesto, distribuido y actividades cuadran sin omisiones', () => {
    const team = makeTeam('team-nukak', 'Nukak', 500000);
    const plan = makePlan('team-nukak', [{ description: 'Traducción Lucas', totalBudget: 500000 }]);

    const rep = buildAccountingTeamReport(team, { evangelizacion: plan }, team);
    expect(rep.status).toBe('CONCILIADO');
    expect(rep.reviewState).toBe('Validado');
    expect(rep.differenceAssignedVsActivities).toBe(0);
  });

  it('consolida el Informe Contable General con KPIs y observaciones de cuadre', () => {
    const t1 = makeTeam('t1', 'E-Pastos', 1600000);
    const t2 = makeTeam('t2', 'Nukak', 500000);
    const gen = buildAccountingGeneralReport([t1, t2], {
      t1: { evangelizacion: makePlan('t1', [{ description: 'Taller', totalBudget: 650000 }]) },
      t2: { evangelizacion: makePlan('t2', [{ description: 'Retiro', totalBudget: 500000 }]) },
    }, 2026);

    expect(gen.totalConsolidatedBudget).toBe(2100000);
    expect(gen.totalActivitiesSum).toBe(1150000);
    expect(gen.totalDifference).toBe(950000);
    expect(gen.observations.length).toBe(1);
    expect(gen.overallStatus).toBe('CON_OBSERVACIONES');
  });
});
