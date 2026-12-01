# Propuesta Técnica 069: Corrección de Nombres en Notificaciones de Usuario y Sincronización Bidireccional de Auditoría

## 1. Contexto y Diagnóstico
Tras auditar en vivo la base de datos remota (`PostgreSQL 15` vía `https://misincol-api.servidor.blog/api`), se identificaron dos brechas de integridad y sincronización:

1. **Nombre Incorrecto en Notificaciones de Usuario:**
   - Al crear el usuario `hudisa` (`hudisapastos@misincol.org`) y actualizar su rol, las notificaciones generadas mostraron `"Usuario Creado: Hugo Solorza"` y `"El rol de \"Hugo Solorza\" ha sido establecido en \"Líder de Equipo\""`.
   - Se requiere garantizar que el sujeto de las notificaciones de creación y cambio de rol sea siempre el `fullName` y `email` del usuario afectado, y enviar la metadata completa (`teamName`, `territory`, `fullName`) desde el frontend.

2. **Bitácora de Auditoría Desconectada del Backend:**
   - `AuditController` solo exponía endpoints `GET` (`/audit/logs`, `/audit/changes`, `/audit/logins`) y `AuditService` mantenía 5 registros mock en memoria sin persistencia real.
   - En el frontend, `auditStorage.ts` y `AuditHistoryService` leían y escribían únicamente en `localStorage`, por lo que `GET /audit/logs` en la base global permanecía en `0`.

---

## 2. Arquitectura de Solución

```mermaid
flowchart LR
    A[Acción de Usuario: Login / Cambio Plan / Rol] --> B[appendAuditLog en Frontend]
    B --> C[Guardar en localStorage]
    B --> D[Enviar POST /audit/logs vía httpClient]
    D -->|Offline| E[Encolar en OutboxQueueService]
    E -->|Reconexión| F[SyncCoordinatorService: syncNow]
    F --> G[Evento offline:sync_reconcile]
    G --> H[AuditHistoryService: GET /audit/logs]
```

---

## 3. Plan de Implementación (< 150 líneas por archivo)

### Backend (`misincolBack`)
1. `backend/src/audit/dto/create-audit-log.dto.ts`: DTO validado para registrar entradas de auditoría.
2. `backend/src/audit/audit.controller.ts`: Nuevo endpoint `@Post('logs')` protegido con `JwtAuthGuard`.
3. `backend/src/audit/audit.service.ts`: Eliminar semillas mock hardcoded, persistir en `JsonDbService` (`audit.json`) mediante `OnModuleInit` y `recordLog`.
4. `backend/src/users/users.service.ts`: Asegurar que al crear usuario o actualizar rol se registre la notificación usando explícitamente `user.fullName` y `user.email`.

### Frontend (`Miincol`)
1. `frontend/src/core/offline/domain/offline.types.ts`: Añadir `'audit'` a `SyncEntityType`.
2. `frontend/src/features/audit/application/audit-sync.helper.ts`: Helper para despachar `POST /audit/logs` (con fallback a outbox si no hay red) y descargar `GET /audit/logs`.
3. `frontend/src/features/audit/application/auditStorage.ts`: Invocar `syncAuditLogToBackend` tras `appendAuditLog`.
4. `frontend/src/features/audit/application/audit-history.service.ts`: Sincronizar con `GET /audit/logs` al iniciar y ante `offline:sync_reconcile`.
5. `frontend/src/features/security/application/security-users-sync.helper.ts`: Enviar `fullName`, `teamName` y `territory` al sincronizar usuarios.

---

## 4. Estado de la Propuesta
- **Estado:** 🟢 APROBADA Y EJECUTADA CON ÉXITO
- **Verificación:** 102/102 pruebas en frontend y 50/50 pruebas en backend aprobadas. Compilaciones limpias en Vite y NestJS. Todos los archivos bajo 150 líneas.
