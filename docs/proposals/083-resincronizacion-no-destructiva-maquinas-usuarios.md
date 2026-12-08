# Propuesta Técnica 083: Resincronización No Destructiva desde la Máquina de Cada Usuario
**Estado:** 🟢 APROBADA Y EJECUTADA

## 1. Problema
Los datos trabajados por los usuarios permanecían en el almacenamiento local de su navegador (`localStorage` e IndexedDB `outbox` con mutaciones en `failed` / `dead_letter`). Al iniciar sesión o reconciliar con el servidor, el flujo anterior podía sobrescribir o dejar atascados esos cambios locales sin subirlos.

## 2. Solución Implementada (Cero Eliminación Local)
- **`OutboxQueueService.requeueFailedMutations()`:** Reencola automáticamente mutaciones `CREATE`/`UPDATE` en estado `failed` o `dead_letter` (con `attempts = 0`) al iniciar `SyncCoordinatorService` y al recuperar conexión.
- **`plan-local-recovery.helper.ts` (`mergeRemoteWithLocalPlans` + `pushUnsyncedLocalPlans`):**
  - Al sincronizar planes remotos, combina de forma no destructiva los objetivos y actividades locales que aún no existen en el servidor.
  - Sube automáticamente al servidor los objetivos y actividades locales faltantes (`misincol_resync_plans_v2_<teamId>`), sin borrar nada de la máquina del usuario.
- **`GeneralInfoService.loadTeamInfo()`:**
  - Sube los datos locales guardados de Informe General al backend (`misincol_resync_gi_v2_<teamId>`) y al hidratar desde `/reports` preserva campos locales no nulos (`biblicalTrainingCount`, `secondGenChurchesCount`, etc.) sin sobrescribirlos con `0`.
