# Propuesta Técnica 078: Corrección de Sincronización de Objetivos y Actividades (`PUT`, DTOs y `objectiveId` Real)

## 1. Contexto y Diagnóstico
El usuario reportó que los objetivos no se estaban guardando/sincronizando correctamente con el servidor.

### Causas Raíz Identificadas
1. **Método HTTP incorrecto (`PATCH` vs `PUT`):** `ObjectivesController` y `ActivitiesController` en el backend exponen `@Put(':id')`, no `@Patch(':id')`. `plan-outbox.helper.ts` enviaba `PATCH`, generando `404`.
2. **Propiedad rechazada en `UpdateObjectiveDto`:** El backend tiene `forbidNonWhitelisted: true` y `UpdateObjectiveDto` no incluye `shortTermGoal`, causando `400 Bad Request` al actualizar objetivos.
3. **Estado `'Iniciado'` fuera del Enum del backend:** `CreateActivityDto` / `UpdateActivityDto` solo aceptan `'Pendiente' | 'En Proceso' | 'Completado'`.
4. **Pérdida de ID remoto del objetivo y colisión con Live Pull:** `Objective` no almacenaba `id` remoto (`o.id`), y `PlanService` ejecutaba `fetchRemotePlansForTeam` durante `offline:sync_reconcile` aun cuando había mutaciones pendientes en `outbox`.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas por archivo)
1. **`plan.types.ts` & `plan-remote-sync.helper.ts`:** Añadir `id?: string` a `Objective` y conservar `o.id` al descargar objetivos del servidor.
2. **`plan-outbox.helper.ts`:**
   - Cambiar `UPDATE` de `'PATCH'` a `'PUT'`.
   - Omitir `shortTermGoal` en `UpdateObjectiveDto`.
   - Mapear `'Iniciado'` ➔ `'En Proceso'` al enviar actividades.
   - Usar el `objectiveId` real cuando esté disponible.
3. **`plan.service.ts`:** Pasar el `id` del objetivo real en `addActivity`/`updateObjective`/`deleteObjective` y saltar `fetchRemotePlansForTeam` en `offline:sync_reconcile` si `outbox.pendingCount() > 0`.

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
