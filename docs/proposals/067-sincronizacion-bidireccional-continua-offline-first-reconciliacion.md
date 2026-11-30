# Propuesta Técnica 067: Sincronización Continua Bidireccional y Reconciliación Online/Offline 100%

## 1. Contexto y Diagnóstico
El usuario ha solicitado garantizar la coherencia absoluta y continua entre la base de datos local del frontend (IndexedDB/Offline Store) y la base de datos global del backend (PostgreSQL/NestJS):
> *"oyes esas dos bd deben de estar sincronizadas al 100 y todo el tiempo para evitar descuadres, la sqlite que maneja el front solo entra a funcionar cunado no hya internet, apenas haya internet verifica si hay cambios y los sube, y sincorniza, revisa eso porfa para evitar porblemas porfa"*

### Diagnóstico del Flujo Actual
1. **Subida en Lote Desconectada:** Cuando el navegador recupera internet, `SyncCoordinatorService` despacha las mutaciones pendientes de `outbox` hacia el backend, pero **no ejecuta un refresco de sincronización inversa (Pull)** para consolidar el estado definitivo de la base de datos global en la base local.
2. **Desincronización en Caliente:** Si un administrador agrega o edita misiones, objetivos o actividades mientras hay internet, los cambios se envían a la base global, pero si falla un endpoint o se realiza una acción en paralelo, las vistas locales pueden quedar desfasadas de la base de datos remota si no hay un ciclo explícito de reconciliación.
3. **Detección Real de Conectividad:** El evento nativo `window.addEventListener('online')` se activa cuando la tarjeta de red se conecta a un router, pero no garantiza que la API global esté respondiendo (ej. caída temporal de túnel Cloudflare o pérdida de paquetes).

---

## 2. Arquitectura de Sincronización 100% en Tiempo Real

```mermaid
flowchart TD
    A[Operación de Usuario: Crear/Editar/Eliminar] --> B{¿Hay Internet y Servidor Online?}
    
    B -->|SÍ: Modo Online Directo| C[1. Enviar Inmediatamente a Base Global API]
    C --> D[2. Actualizar DB Local como Copia Fiel]
    D --> E[3. Emite Evento Reactivo en ServiceBus]
    
    B -->|NO: Modo Offline Seguro| F[1. Guardar en DB Local IndexedDB]
    F --> G[2. Encolar Mutación en Outbox Queue]
    G --> H[3. Mostrar Indicador de Modo Sin Conexión]
    
    I[Evento: Reconexión de Internet] --> J[NetworkStatusService: Valida GET /health]
    J -->|Servidor Confirmado| K[SyncCoordinatorService: syncNow]
    K --> L[FASE PUSH: Despachar Lote Outbox FIFO hacia Backend]
    L --> M[FASE PULL: Descargar Estado Consolidado de la Base Global]
    M --> N[FASE RECONCILIACIÓN: Sobrescribir DB Local con Datos Oficiales]
    N --> O[Notificar: Sincronización Exitosa y Refrescar Vistas]
```

---

## 3. Plan de Implementación Modular

### A. Reconciliación Bidireccional en `SyncCoordinatorService` (`src/core/offline/application/sync-coordinator.service.ts`)
- **Fase Push:** Despacha ordenadamente las mutaciones de `outbox` hacia `/teams`, `/objectives`, `/activities`, `/users`.
- **Fase Pull Automática:** Al vaciar la cola o al reconectar, emite un evento `offline:sync_reconcile` a través del `serviceBus`.
- **Heartbeat Adaptativo:** Cada 15 segundos verifica la salud de la API remota. Si detecta mutaciones pendientes y servidor disponible, dispara la sincronización automáticamente sin intervención del usuario.

### B. Auto-Refresco Reactivo en `admin-dashboard.service.ts` y `plan.service.ts`
- **En `AdminDashboardService`:**
  - Suscripción al evento `offline:sync_reconcile` del `serviceBus`.
  - Recarga en segundo plano desde `GET /teams` para unificar la lista de equipos y métricas de presupuesto con la base global.
- **En `PlanService`:**
  - Suscripción al evento `offline:sync_reconcile`.
  - Re-evaluación y mezcla con `fetchRemotePlansForTeam` para que las actividades y objetivos de la misión activa queden idénticos a los de la base global.

### C. Certificación de Salud del Servidor en `NetworkStatusService` (`src/core/offline/application/network-status.service.ts`)
- Validar `GET /health` antes de permitir que la cola outbox asuma conectividad plena.
- Evitar ráfagas de reintentos infructuosos si el backend está en mantenimiento temporal.

---

## 4. Archivos Involucrados y Cumplimiento de Gobernanza Técnica
1. `frontend/src/core/offline/application/sync-coordinator.service.ts` (Límite: $\le 150$ líneas)
2. `frontend/src/core/offline/application/network-status.service.ts` (Límite: $\le 150$ líneas)
3. `frontend/src/core/bus/bus.types.ts` (Límite: $\le 150$ líneas)
4. `frontend/src/features/admin/application/admin-dashboard.service.ts` (Límite: $\le 150$ líneas)
5. `frontend/src/features/plans/application/plan.service.ts` (Límite: $\le 150$ líneas)
6. Pruebas unitarias de sincronización y build de producción.

---

## 5. Estado de la Propuesta
- **Estado:** 🟢 APROBADA Y EJECUTADA CON ÉXITO
- **Verificación:** 102/102 pruebas unitarias pasando (25 suites). Compilación limpia de producción (`vite build`).
