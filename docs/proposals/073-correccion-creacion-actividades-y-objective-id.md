# Propuesta Técnica 073: Corrección de Creación de Actividades en Misiones Nuevas y Sincronización de `objectiveId`

## 1. Contexto y Diagnóstico
El cliente reportó que el sistema no le permitía crear una actividad tras registrar su nueva misión (`E-Pastos`, ID `team-1796147510887`, `totalBudget = 0`).

### Causas Raíz Identificadas
1. **Bloqueo por Presupuesto `0` (`phase-modals.component.ts` + `activity-modal.component.ts`):**
   - Cuando una misión tiene `totalBudget = 0` (sin presupuesto asignado aún), `remainingTeamBudget()` vale `0`, por lo que `ActivityModalComponent` rechazaba cualquier actividad con presupuesto mayor a `$0` con el error *"Límite Presupuestal Superado"*.
2. **Objetivo inexistente en `applyAddActivity` (`planActivityActions.ts`):**
   - Si se seleccionaba un número de objetivo (1–4) que aún no existía en `currentPlan.objectives`, `objectives.map(...)` descartaba silenciosamente la nueva actividad.
3. **ID duplicado `team-team-...` y `obj-1` fijo (`plan-outbox.helper.ts`):**
   - `queueActivityMutation` y `queueObjectiveMutation` anteponían `team-` incluso cuando `teamId` ya iniciaba con `team-` (ej. `team-team-1796147510887`), y hardcodeaban `obj-1` en lugar de usar `data.objectiveNumber`.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas)
1. **`phase-modals.component.ts` & `plan.service.ts`:** Si `teamTotalBudget() <= 0`, no imponer límite bloqueante de `$0` (`maxAllowedBudget = undefined`) y actualizar siempre `teamTotalBudget` aunque sea `0`.
2. **`planActivityActions.ts`:** Si el `objectiveNumber` seleccionado no existe aún en la fase, crear automáticamente el objetivo contenedor antes de insertar la actividad.
3. **`plan-outbox.helper.ts`:** Normalizar prefijo `team-` sin duplicarlo y usar `data?.objectiveNumber || 1`.

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
