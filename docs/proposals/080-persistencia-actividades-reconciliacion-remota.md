# Propuesta Técnica 080: Persistencia de Actividades en Reconciliación Remota
**Estado:** 🟢 APROBADA Y EJECUTADA

## 1. Diagnóstico del Problema
Al crear una actividad y volver a iniciar sesión (o al ejecutarse la reconciliación periódica cada 8s), las actividades desaparecían porque:
1. `plan-outbox.helper.ts` envía `objectiveId` con formato sintético `team-<id>-phase-<phase>-obj-<n>` cuando el objetivo aún no tiene un ID remoto asignado.
2. En `plan-remote-sync.helper.ts`, `matchesTeam(a.objectiveId, teamId)` comparaba igualdad exacta (`c === t`) tras quitar `team-`, lo cual siempre devolvía `false` para `team-<id>-phase-<phase>-obj-<n>`. Así, `teamActs` quedaba vacío y `applyRemotePlans()` sobrescribía `localStorage` borrando las actividades.
3. Si la fase aún no tenía objetivos en `/objectives` (`phaseObjs.length === 0`), las actividades remotas de esa fase tampoco se reconstruían.
4. `loadTeamPlans()` podía sobrescribir datos locales mientras aún existían mutaciones pendientes en el `OutboxQueueService`.

## 2. Solución Aplicada (Solo Frontend, $\le 150$ líneas por archivo)
- `plan-remote-sync.helper.ts`: `matchesTeam` ahora reconoce el prefijo `<team>-phase-` y `fetchRemotePlansForTeam` reconstruye los objetivos desde `teamActs` cuando `phaseObjs.length === 0`.
- `plan.service.ts`: `loadTeamPlans()` evita aplicar el snapshot remoto si `outbox.pendingCount() > 0`.
- `plan-outbox.helper.ts`: incluye `shortTermGoal`, `mediumTermGoal` y `longTermGoal` al crear actividades.
- `plan-remote-sync.helper.spec.ts`: pruebas unitarias para ambos escenarios (con y sin objetivos remotos).
