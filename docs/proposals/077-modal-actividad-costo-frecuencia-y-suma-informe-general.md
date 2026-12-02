# Propuesta Técnica 077: Reorganización de Formulario de Actividad (Responsable + Costo × Meses) y Suma Viva en Informe General

## 1. Contexto y Diagnóstico
El usuario solicitó:
1. En el modal de creación/edición de actividades:
   - Mover el selector de **Responsable** al lado de **Estado Inicial**.
   - Debajo, colocar el **Costo de la Actividad (COP)** junto a **Frecuencia** y **Repeticiones / Año (Meses)**, multiplicando el valor por las repeticiones para mostrar el **Total Actividad** y restarlo del **Disponible**.
2. En **Informe General** (`Presupuesto por Pilar Estratégico`):
   - Que las 5 tarjetas de pilares (`1. Inv. y Diagnóstico` ... `5. Autocuidado Obrero`) sumen automáticamente el `totalBudget` de todas las actividades registradas en cada fase.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas por archivo)
1. **`activity-basic-fields.component.ts` & `activity-schedule-fields.component.ts`:**
   - Mover el selector de **Responsable** a la fila de 2 columnas junto a **Estado Inicial**.
   - Colocar en la fila inferior de 3 columnas: **Costo por Ejecución (COP)** (`unitBudget`), **Frecuencia de la Actividad** (con sugerencia automática de repeticiones al cambiar) y **Repeticiones / Año**.
2. **`activity-modal.component.ts` & `activity-budget-dates-fields.component.ts` & `planActivityActions.ts`:**
   - Calcular `calculatedTotal()` como `(unitBudget * timesPerYear)` cuando `unitBudget > 0` (o suma mensual si se usan los meses), mostrándolo en tiempo real y restándolo de `Disponible`.
3. **`general-info.service.ts`:**
   - Suscribirse a `pdm:plan_persisted`, `activity:created`, `activity:updated`, `activity:deleted` y `offline:sync_reconcile` para recalcular `budgetBreakdown = computePillarBudgetsFromPlans(teamId)` en tiempo real sin que `fetchRemoteGeneralInfo` lo sobrescriba con ceros.

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
