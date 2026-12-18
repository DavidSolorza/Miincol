# Propuesta Técnica 084: Bloque 2 — Adaptación Frontend (Coordinadora Nacional, Reporte PDF por Ministerio, Calendario por Equipo y Notificaciones Push Prioritarias)

**Estado:** 🟢 APROBADA Y EJECUTADA  
**Fecha:** 2026-12-17  
**Alcance:** `frontend/` (Angular 19+ Standalone + Signals, Vertical Slicing, límite estricto < 150 líneas por archivo)

---

## 1. Objetivo y Contexto
Sincronizar el frontend (`frontend/src/`) con los 4 módulos implementados en el backend (`misincolBack` - Bloque 1), garantizando:
1. Soporte completo para el rol **`ROLE_COORDINADORA_NACIONAL`** (Carolina Salgar y Lóida) con capacidades operativas equivalentes a Coordinador de Equipos (`ROLE_NACIONAL`) y bloqueo visual de acciones exclusivas de Director General.
2. Visualización y descarga del **Reporte PDF por Ministerio / Equipo** consumiendo los nuevos endpoints del backend con la jerarquía exacta solicitada.
3. Nuevo módulo vertical **`features/calendar`** para la gestión y consulta del **Calendario por Equipo**.
4. **Notificaciones Push Prioritarias** integradas con WebSocket (`notification:push`), permiso de navegador/dispositivo, suscripción al backend y navegación contextual al hacer clic.

---

## 2. Arquitectura Propuesta por Módulo (Vertical Slicing < 150 líneas/archivo)

### 2.1. Rol `ROLE_COORDINADORA_NACIONAL` (Carolina y Lóida)
* **Qué cambia:**
  * `frontend/src/features/auth/domain/auth.types.ts`: agregar `'ROLE_COORDINADORA_NACIONAL'` y `'coordinadora_nacional'` a `UserRole`.
  * `frontend/src/app/auth/appSession.types.ts` y `app-session.service.ts`: agregar campo opcional `backendRole?: string` en `AuthSession` (preservando retrocompatibilidad con `'admin'` para navegación/capacidades de Coordinación Nacional, diferenciando cuando `backendRole === 'ROLE_DIRECTOR_GENERAL'` vs `ROLE_COORDINADORA_NACIONAL` / `ROLE_NACIONAL`).
  * `frontend/src/features/auth/infrastructure/login-view.component.ts` y `verifyAuthCredentials.ts`: reconocer `res.user?.role === 'ROLE_COORDINADORA_NACIONAL'` (y alias `coordinadora_nacional` / `coordinadora`) para enrutar a `ADMIN_DASHBOARD` con etiqueta `"Coordinadora Nacional"`.
  * `frontend/src/features/security/domain/security.types.ts`, `security-users-sync.helper.ts`, `security-users.service.ts` y `security-constraints.helper.ts`: mapear `ROLE_COORDINADORA_NACIONAL` manteniendo `director.executive.manage` bloqueado/oculto en la UI, sin alterar `ROLE_NACIONAL`, `ROLE_DIRECTOR_GENERAL`, `ROLE_LIDER`, `ROLE_USUARIO` ni `ROLE_ADMINISTRADORA`.
  * `frontend/src/app/ui/app-header-user-profile.component.ts` y `app-workspace.component.ts`: mostrar badge de `"Coordinadora Nacional"` y ocultar opciones exclusivas de Director General cuando corresponda.

### 2.2. Reporte PDF por Ministerio / Equipo
* **Endpoints consumidos (`httpClient`):**
  * `GET /api/reports/ministry/:teamId/data` (estructura jerárquica JSON).
  * `GET /api/reports/ministry/:teamId/pdf` (descarga binaria `application/pdf` vía `Blob` + `fetch`/token usando helper en `core/http/` o `features/reports/application/`).
* **Estructura propuesta en `frontend/src/features/reports/`:**
  * `domain/report.types.ts`: interfaces `MinistryReportData`, `MinistryObjectiveReport`, `MinistryActivityReport`.
  * `application/ministry-report.service.ts` (< 150 líneas): carga de `/reports/ministry/:teamId/data` y descarga/apertura en nueva pestaña de `/reports/ministry/:teamId/pdf` con estado de carga y error.
  * `infrastructure/reportModal/report-ministry-preview.component.ts` (< 150 líneas): renderiza la jerarquía exacta:
    1. Arriba: **Costo / Presupuesto total del ministerio o equipo**.
    2. Por cada **Objetivo** (en el orden actual de la hoja): título + **costo distribuido**.
    3. Debajo de cada objetivo: listado de **actividades con su costo presupuestado**.
  * `infrastructure/report-modal.component.ts` y `reportModal/report-header-and-summary.component.ts`: agregar botón **"Descargar PDF Ministerio"** y **"Ver PDF"** junto a la opción de impresión existente, reutilizando el modal actual.

### 2.3. Módulo de Calendario por Equipo (`frontend/src/features/calendar/`)
* **Endpoints consumidos:**
  * `GET /api/calendar/events?teamId=&from=&to=&eventType=&status=`
  * `POST /api/calendar/events`
  * `PUT /api/calendar/events/:id` y `PATCH /api/calendar/events/:id`
  * `PATCH /api/calendar/events/:id/cancel`
  * `DELETE /api/calendar/events/:id`
* **Vertical Slicing (< 150 líneas por archivo):**
  * `domain/calendar.types.ts`: tipos `CalendarEvent`, `CalendarEventType` (`MEETING`, `ACTIVITY_CLOSURE`, `DOCUMENT_DEADLINE`, `SCHEDULED_ACTIVITY`), `CalendarEventStatus` (`SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`), filtros y DTOs.
  * `application/calendar.service.ts`: Signals para `events`, `loading`, `error`, `selectedTeamId`, `filters`, CRUD contra `/calendar/events`, verificación de permisos de mutación (bloqueando creación/edición en UI para `director_general` y `member`/`ROLE_USUARIO`), y suscripción a `offline:sync_reconcile` / `calendar:updated`.
  * `infrastructure/calendar-view.component.ts`: vista principal con filtro por equipo (visible para roles nacionales/observadores; fijo al equipo propio para líderes/miembros), filtros por tipo/estado, estados explícitos de carga, vacío y error.
  * `infrastructure/components/calendar-event-list.component.ts`: tarjetas cronológicas por fecha con badges de tipo y estado.
  * `infrastructure/components/calendar-event-detail-modal.component.ts`: detalle completo del evento (tipo, fecha/hora, estado, equipo, acciones de editar/cancelar/eliminar según rol).
  * `infrastructure/components/calendar-event-form-modal.component.ts`: modal de creación/edición con validación de fechas (`endDate >= startDate`, `dueDate >= startDate`).
* **Integración en navegación:**
  * Agregar `'calendar'` a `activeView` en `AppSessionService`, `AppWorkspaceComponent`, `PlanSidebarComponent` / `SidebarSegmentedControlComponent` y botón rápido en `AppHeaderComponent` (vista nacional).

### 2.4. Notificaciones Push Prioritarias en la UI
* **Endpoints y eventos consumidos:**
  * `POST /api/notifications/push-subscriptions`, `GET /api/notifications/push-subscriptions`, `DELETE /api/notifications/push-subscriptions/:id`, `GET /api/notifications/push-status`.
  * Evento WebSocket `notification:push` en `RealtimeSocketService` (`core/realtime/realtime-socket.service.ts`).
* **Estructura propuesta:**
  * `frontend/src/features/notifications/domain/notification.types.ts`: extender con `priority?: 'HIGH' | 'NORMAL'`, `channel?: 'PUSH_PRIORITY' | 'EMAIL_NORMAL'`, `actionUrl?: string`, `targetView?: string`, `teamId?: string`, `eventId?: string`, y tipo `PushSubscriptionRecord`.
  * `frontend/src/features/notifications/application/push-notifications.service.ts` (< 150 líneas):
    * Solicita `Notification.requestPermission()` **solo tras interacción explícita del usuario** (botón/banner en la campana o cabecera).
    * Registra/envía el token o suscripción del navegador a `POST /notifications/push-subscriptions`.
    * Escucha `notification:push` desde `serviceBus` (publicado por `RealtimeSocketService`), muestra Toast prioritario + `new Notification(...)` del navegador si la app está en segundo plano (`document.hidden`), y maneja el evento `onclick` para enfocar la ventana y navegar a `calendar`, `plans` o la sección correspondiente.
  * `frontend/src/features/notifications/infrastructure/components/notification-item.component.ts` y `notification-popover.component.ts`:
    * Diferenciar visualmente **`PUSH_PRIORITY` (`HIGH`)** (borde/badge rojo-ámbar `"Prioritaria"`, ícono de alerta/campana destacada) frente a **`EMAIL_NORMAL` (`NORMAL`)**.
    * Incluir botón de activación de notificaciones push en el popover (`Activar alertas prioritarias`) y navegación al hacer clic en la notificación.
  * `frontend/src/core/realtime/realtime-socket.service.ts`: agregar `'calendar:updated'` a `SYNC_EVENTS` y reenviar `'notification:push'` al `serviceBus`.

---

## 3. Impacto en el Repositorio y Reglas de Calidad
- **Regla de 150 líneas:** Todos los archivos nuevos y modificados se mantendrán estrictamente por debajo de 150 líneas.
- **Sin SDKs opacos:** Toda comunicación HTTP usará `httpClient` / `fetch` nativo con el JWT existente.
- **Pruebas:** Se agregarán specs unitarias (`.spec.ts`) para `CalendarService`, `MinistryReportService`, `PushNotificationsService` y mapeo de `ROLE_COORDINADORA_NACIONAL`, y se verificará `npm run build` y tests en `frontend/`.

---

## 4. Pausa para Aprobación
Por favor confirma si apruebas esta propuesta o si deseas ajustar algún detalle (por ejemplo, ubicación exacta del botón de Calendario en el menú o diseño del modal de Reporte PDF) antes de iniciar la implementación.
