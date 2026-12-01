# Propuesta Técnica 070: Historial Unificado de Ingresos (Todos los Roles) y Acciones Relevantes

## 1. Contexto y Diagnóstico
El usuario solicitó que el historial de ingresos y monitoreo del sistema registre a **todos los usuarios** (administradores, directores, líderes de equipo y usuarios normales), con **fecha/hora coherente** y **las acciones más relevantes** del sistema, trabajando exclusivamente en el **frontend** sin modificar el backend ni subir cambios aún.

### Causas Raíz Identificadas
1. **Ingresos omitidos en `AppSessionService`:** `handleAdminLogin`, `handleDirectorGeneralLogin` y `handleMemberLogin` no registraban el evento `login` en `appendAuditLog`; únicamente `handleTeamLogin` lo hacía.
2. **Carga vacía en `AuditHistoryService.loadAllLogs()`:** Iteraba únicamente sobre `INITIAL_AUDIT_LOGS_BY_TEAM` (vacío tras eliminar semillas mock), ignorando todas las claves `misincol_audit_logs_*` almacenadas en `localStorage` (incluyendo `national` y equipos creados dinámicamente).
3. **Filtro excluyente en `changeLogs`:** Filtraba `l.previousValue !== undefined`, ocultando acciones relevantes como creación de misiones, usuarios, actividades, objetivos y asignaciones de rol que no tenían `previousValue`.
4. **Incoherencia horaria UTC vs Local:** `audit-logins-table` y `audit-changes-table` usaban `log.timestamp.slice(0, 10)` (fecha UTC) junto con la hora local Colombia, generando desfase de fecha después de las 7:00 p. m.
5. **Acciones relevantes faltantes:** Operaciones administrativas en `AdminDashboardService` (crear/editar/eliminar misión) y `SecurityUsersService` (crear/editar/eliminar usuario y cambio de rol) no invocaban `appendAuditLog`.

---

## 2. Solución Modular (< 150 líneas por archivo)
1. **Registro Universal de Ingresos (`appSession.helpers.ts` + `app-session.service.ts`):** Registrar `login` con `userName`, `userRole` explícito, `teamId` y `teamName` para todos los perfiles (`Coordinador de Equipos`, `Director General`, `Líder de Equipo`, `Usuario de Equipo`).
2. **Lectura Completa y Hora Coherente (`auditStorage.ts` + `audit-history.service.ts`):**
   - `formatTimeHour` con hora y segundos locales; nuevo helper `formatLocalDate` para mostrar fecha local consistente.
   - `loadAllLogs()` escanea todas las claves `misincol_audit_logs_*` en `localStorage` y las fusiona con `GET /audit/logs`.
   - `changeLogs` muestra todas las acciones relevantes (`actionType !== 'login'`).
3. **Renderizado Adaptativo (`audit-changes-table.component.ts`):** Si existe comparativa (`previousValue` / `newValue`), la muestra; en caso contrario, muestra el detalle claro de la acción relevante.
4. **Cobertura de Acciones Relevantes (`admin-dashboard.service.ts`, `security-users.service.ts`):** Registrar creación, edición y eliminación de misiones y usuarios, así como asignación de roles.

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend, pendiente de subir por instrucción del usuario)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
