# Propuesta Técnica 079: Presupuesto Inicial en `$0` al Crear Misión y Validación Visual con Scroll Guiado
**Estado:** 🟢 APROBADA Y EJECUTADA

## 1. Contexto y Diagnóstico
El usuario reportó dos necesidades:
1. **Presupuesto inicial de 15 millones forzado:** Al crear o editar una misión, aparecía `15000000` por defecto y aunque se cambiara a `0`, el sistema lo guardaba con `15000000` debido a operadores `|| 15000000`.
2. **Validación visual y scroll guiado:** Cuando falta una casilla obligatoria, debe resaltarse en rojo y desplazar automáticamente el scroll del modal hacia ese campo.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas por archivo)
1. **Presupuesto en `0` por defecto:**
   - Reemplazar `15000000` por `0` en `DEFAULT_FORM` de `team-modal.component.ts` y usar `Number(val ?? 0)` (sin `|| 15000000`) en `admin-dashboard.service.ts`, `admin-teams-sync.helper.ts` y `admin-teams-deduplication.helper.ts`.
2. **Resaltado en rojo y scroll guiado (`form-validation.helper.ts`):**
   - Helper compartido `scrollToFirstInvalidField()` que busca `[data-invalid="true"]`, ejecuta `scrollIntoView({ behavior: 'smooth', block: 'center' })` y enfoca el campo.
   - Aplicado en `TeamModalComponent` (`team-general-fields`, `team-leader-fields`) y `ActivityModalComponent` (`activity-basic-fields`, `activity-responsible-select`).

---

## 3. Estado
- **Estado:** 🟡 EN EJECUCIÓN
