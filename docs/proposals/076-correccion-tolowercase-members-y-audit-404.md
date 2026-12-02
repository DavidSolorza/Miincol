# Propuesta Técnica 076: Corrección de Excepción `t.toLowerCase is not a function` en Creación de Actividades

## 1. Contexto y Diagnóstico
Al intentar crear una actividad, la consola del cliente reportó:
- `⚠️ Excepción Angular Runtime / UI: t.toLowerCase is not a function`
- `🚨 HTTP POST https://misincol-api.servidor.blog/api/audit/logs ➔ 404 (Cannot POST /api/audit/logs)`

### Causas Raíz Identificadas
1. **Objetos `TeamMember` tratados como `string` en `members`:**
   - El backend devuelve `team.members` como arreglo de objetos (`{ id, fullName, contactInfo, roleInTeam }`), pero `buildDefaultMembers` (`general-info-defaults.ts`), `mergeBackendTeams` (`admin-teams-deduplication.helper.ts`) y la búsqueda en `AdminDashboardService` llamaban `.toLowerCase()` directamente asumiendo `string[]`.
   - Al abrir el modal de actividad (`ActivityScheduleFieldsComponent`), se leía `generalInfoService.currentInfo().teamData.members`, disparando `t.toLowerCase is not a function`.
2. **Endpoint `POST /api/audit/logs` aún no desplegado en el servidor remoto:**
   - Mientras el backend remoto no despliegue `@Post('logs')` en `AuditController`, las llamadas de auditoría devuelven `404`.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas por archivo)
1. **`general-info-defaults.ts`:** Normalizar cualquier entrada en `teamMembers` (objeto o string) a texto seguro antes de aplicar `.toLowerCase()`, y eliminar nombres ficticios residuales (`Aída Secue`, `Santiago Ramos`).
2. **`admin-teams-deduplication.helper.ts`:** Normalizar `members` a `string[]` al fusionar datos del servidor.
3. **`admin-dashboard.service.ts` y `plan-remote-sync.helper.ts`:** Blindar con `String(...)` antes de `.toLowerCase()`.
4. **`audit-sync.helper.ts`:** Detectar `404` en `/audit/logs` para evitar reintentos repetidos en la misma sesión hasta que el servidor sea actualizado.

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
