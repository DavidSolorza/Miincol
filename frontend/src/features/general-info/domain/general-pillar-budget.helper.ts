import type { PillarBudgetBreakdown } from './general-info.types';
import { getPlansForTeam } from '../../plans/application/teamPlanLoader';

// Calcula dinámicamente el presupuesto por pilar sumando las actividades reales de cada fase PDM
export function computePillarBudgetsFromPlans(teamId: string): PillarBudgetBreakdown {
  const plans = getPlansForTeam(teamId);

  const getPhaseBudget = (phaseKey: string): number => {
    const objs = plans[phaseKey]?.objectives || [];
    return objs
      .flatMap((o) => o.activities || [])
      .reduce((sum, a) => {
        const u = Number(a.unitBudget) || 0, t = Number(a.timesPerYear) || 1;
        return sum + (u > 0 ? u * t : (Number(a.totalBudget) || 0));
      }, 0);
  };

  const getPhaseExecuted = (phaseKey: string): number => {
    const objs = plans[phaseKey]?.objectives || [];
    return objs
      .flatMap((o) => o.activities || [])
      .filter((a) => a.state === 'Completado' || a.state === 'Terminado')
      .reduce((sum, a) => {
        const u = Number(a.unitBudget) || 0, t = Number(a.timesPerYear) || 1;
        return sum + (u > 0 ? u * t : (Number(a.totalBudget) || 0));
      }, 0);
  };

  const investigacionBudget = getPhaseBudget('investigacion');
  const encarnacionBudget = getPhaseBudget('encarnacion');
  const evangelizacionBudget = getPhaseBudget('evangelizacion');
  const entrenamientoBudget = getPhaseBudget('entrenamiento');
  const autocuidadoBudget = getPhaseBudget('autocuidado');
  let monthlySpent = 0;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(`misincol_monthly_expenses_${teamId}`) : null;
    if (raw) monthlySpent = Object.values(JSON.parse(raw) as Record<string, unknown>).reduce<number>((s, v) => s + (Number(v) || 0), 0);
  } catch { /* ignore */ }
  const executedFromActs =
    getPhaseExecuted('investigacion') +
    getPhaseExecuted('encarnacion') +
    getPhaseExecuted('evangelizacion') +
    getPhaseExecuted('entrenamiento') +
    getPhaseExecuted('autocuidado');
  const executedTotalBudget = monthlySpent > 0 ? monthlySpent : executedFromActs;

  return {
    investigacionBudget,
    encarnacionBudget,
    evangelizacionBudget,
    entrenamientoBudget,
    autocuidadoBudget,
    executedTotalBudget,
  };
}
