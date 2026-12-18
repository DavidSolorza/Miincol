import type { OutboxQueueService } from '../../../core/offline/application/outbox-queue.service';
import type { Activity, Objective, PhasePlan, PhaseType } from '../domain/plan.types';

const VALID_STAGES_BY_AREA: Record<string, string[]> = {
  Investigación: ['Contacto'],
  Encarnación: ['Contacto', 'Comunicar', 'Respuesta'],
  Evangelización: ['Respuesta', 'Reunirse', 'Consolidar'],
  Entrenamiento: ['Consolidar', 'Liderazgo', 'Desarrollo eclesial'],
  Autocuidado: ['Auto-cuidado'],
  'Auto-cuidado': ['Auto-cuidado'],
};

export function resolveValidStage(area: string, stage?: string): string {
  const allowed = VALID_STAGES_BY_AREA[area] || ['Contacto'];
  if (stage && allowed.includes(stage)) return stage;
  return allowed[0] || 'Contacto';
}

export function queueActivityMutation(
  outbox: OutboxQueueService,
  action: 'CREATE' | 'UPDATE' | 'DELETE',
  activityId: string,
  teamId: string,
  phaseId: PhaseType,
  data?: Partial<Activity> & { objectiveRemoteId?: string }
): void {
  const method = action === 'CREATE' ? 'POST' : action === 'UPDATE' ? 'PUT' : 'DELETE';
  const endpoint = action === 'CREATE' ? '/activities' : `/activities/${activityId}`;

  const cleanTeam = String(teamId || '').replace(/^team-/i, '');
  const teamPrefix = cleanTeam ? `team-${cleanTeam}` : 'team-default';
  const objNum = data?.objectiveNumber || 1;
  const mapStatus = (st?: string) => (st === 'Terminado' || st === 'Completado' ? 'Completado' : (st === 'Iniciado' || st === 'En Proceso' || st === 'Consolidado' ? 'En Proceso' : 'Pendiente'));
  const payload: Record<string, any> = {};
  if (action === 'CREATE') {
    const area = data?.essentialArea || 'Investigación';
    payload.objectiveId = data?.objectiveRemoteId || `${teamPrefix}-phase-${phaseId}-obj-${objNum}`;
    payload.description = data?.description || 'Nueva actividad';
    payload.status = mapStatus(data?.state || (data as any)?.status);
    payload.essentialArea = area;
    payload.stage = resolveValidStage(area, data?.stage);
    payload.areaLevel = data?.areaLevel || 'Pionera';
    payload.unitBudget = Number(data?.unitBudget) || 0;
    payload.timesPerYear = Number(data?.timesPerYear) || 1;
    payload.startDate = data?.startDate || '2026-01-01';
    payload.endDate = data?.endDate || '2026-12-31';
    payload.responsible = data?.responsible || 'Líder';
    if (data?.frequency) payload.frequency = data.frequency;
    if (data?.currentSituation) payload.currentSituation = data.currentSituation;
    if (data?.shortTermGoal) payload.shortTermGoal = data.shortTermGoal;
    if (data?.mediumTermGoal) payload.mediumTermGoal = data.mediumTermGoal;
    if (data?.longTermGoal) payload.longTermGoal = data.longTermGoal;
  } else if (action === 'UPDATE' && data) {
    if (data.description !== undefined) payload.description = data.description;
    if (data.state !== undefined || (data as any).status !== undefined) payload.status = mapStatus(data.state || (data as any).status);
    if (data.essentialArea !== undefined) payload.essentialArea = data.essentialArea;
    if (data.stage !== undefined || data.essentialArea !== undefined) {
      const area = data.essentialArea || 'Investigación';
      payload.stage = resolveValidStage(area, data.stage);
    }
    if (data.areaLevel !== undefined) payload.areaLevel = data.areaLevel;
    if (data.unitBudget !== undefined) payload.unitBudget = Number(data.unitBudget);
    if (data.timesPerYear !== undefined) payload.timesPerYear = Number(data.timesPerYear);
    if (data.startDate !== undefined) payload.startDate = data.startDate;
    if (data.endDate !== undefined) payload.endDate = data.endDate;
    if (data.responsible !== undefined) payload.responsible = data.responsible;
    if (data.frequency !== undefined) payload.frequency = data.frequency;
    if (data.currentSituation !== undefined) payload.currentSituation = data.currentSituation;
    if (data.shortTermGoal !== undefined) payload.shortTermGoal = data.shortTermGoal;
    if (data.mediumTermGoal !== undefined) payload.mediumTermGoal = data.mediumTermGoal;
    if (data.longTermGoal !== undefined) payload.longTermGoal = data.longTermGoal;
    if (data.monthlyBudget !== undefined) payload.monthlyBudget = Array.from({ length: 12 }, (_, i) => Number(data.monthlyBudget?.[i + 1]) || 0);
  }
  outbox.enqueue({ entityType: 'activity', entityId: activityId, action, endpoint, method, payload }).catch(() => {});
}

export function queueObjectiveMutation(
  outbox: OutboxQueueService,
  action: 'CREATE' | 'UPDATE' | 'DELETE',
  objNum: number,
  teamId: string,
  phaseId: PhaseType,
  data?: Partial<Objective>
): void {
  const cleanTeam = String(teamId || '').replace(/^team-/i, '');
  const teamPrefix = cleanTeam ? `team-${cleanTeam}` : 'team-default';
  const objId = data?.id || `${teamPrefix}-phase-${phaseId}-obj-${objNum}`;
  const method = action === 'CREATE' ? 'POST' : action === 'UPDATE' ? 'PUT' : 'DELETE';
  const endpoint = action === 'CREATE' ? '/objectives' : `/objectives/${objId}`;

  const payload: Record<string, any> = {};
  if (action === 'CREATE') {
    const area = data?.essentialArea || 'Investigación';
    payload.teamId = teamId;
    payload.pillarId = phaseId;
    payload.dynamicPosition = objNum;
    payload.title = data?.title || `Objetivo Estratégico #${objNum}`;
    payload.description = data?.description || 'Descripción del objetivo';
    payload.essentialArea = area;
    payload.stage = resolveValidStage(area, data?.stage);
    if (data?.areaLevel) payload.level = data.areaLevel;
    if (data?.shortTermGoal) payload.shortTermGoal = data.shortTermGoal;
    if (data?.mediumTermGoal) payload.mediumTermGoal = data.mediumTermGoal;
    if (data?.longTermGoal) payload.longTermGoal = data.longTermGoal;
  } else if (action === 'UPDATE' && data) {
    if (data.title !== undefined) payload.title = data.title;
    if (data.description !== undefined) payload.description = data.description;
    if (data.essentialArea !== undefined) payload.essentialArea = data.essentialArea;
    if (data.stage !== undefined || data.essentialArea !== undefined) {
      const area = data.essentialArea || 'Investigación';
      payload.stage = resolveValidStage(area, data.stage);
    }
    if (data.areaLevel !== undefined) payload.level = data.areaLevel;
    if (data.shortTermGoal !== undefined) payload.shortTermGoal = data.shortTermGoal;
    if (data.mediumTermGoal !== undefined) payload.mediumTermGoal = data.mediumTermGoal;
    if (data.longTermGoal !== undefined) payload.longTermGoal = data.longTermGoal;
  }

  outbox.enqueue({
    entityType: 'objective',
    entityId: objId,
    action,
    endpoint,
    method,
    payload,
  }).catch(() => {});
}

export function applyMappedEntityId(plans: Record<string, PhasePlan>, entityType: string, localId: string, remoteId: string): Record<string, PhasePlan> | null {
  let changed = false;
  const next: Record<string, PhasePlan> = { ...plans };
  for (const pk of Object.keys(next)) {
    next[pk] = {
      ...next[pk],
      objectives: (next[pk].objectives || []).map((o) => {
        const hitObj = entityType === 'objective' && (o.id === localId || localId.endsWith(`-phase-${pk}-obj-${o.number}`));
        if (hitObj) changed = true;
        const activities = (o.activities || []).map((a) => (entityType === 'activity' && a.id === localId ? ((changed = true), { ...a, id: remoteId }) : a));
        return { ...(hitObj ? { ...o, id: remoteId } : o), activities };
      }),
    };
  }
  return changed ? next : null;
}
