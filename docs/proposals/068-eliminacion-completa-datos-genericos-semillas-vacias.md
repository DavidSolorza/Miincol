# Propuesta Técnica 068: Eliminación Completa de Datos Genéricos y Semillas Mock por Defecto

## 1. Contexto y Diagnóstico
El usuario ha auditado la base de datos remota y verificado que se encuentra limpia en ceros (únicamente 1 usuario activo: Hugo Solorza). Sin embargo, el despliegue del frontend aún mostraba 6 misiones territoriales ("Misión Pastos", "Misión Nasa", etc.) y presupuestos acumulados de prueba:
> *"oye en el despliegue miora loq ue me parece cunaod no deberia de haber nada porqe slimpiamos y la base de datos ya la revise y esta vacia solo un uusario, etces revisa que pasa. oye le sistema llena todos los datos por defecto los datos genericos, elimina los datos enericos por completo porfa"*

### Causa Raíz Identificada
1. **Fallback Mock en Frontend (`initialTeams/index.ts` y `admin-dashboard.service.ts`):** `INITIAL_NATIONAL_TEAMS` inicializaba 6 misiones fijas cuando `localStorage` o el backend estaban vacíos.
2. **Fallback Mock en Backend (`initial-teams.data.ts` y `teams.service.ts`):** `INITIAL_TEAMS_DATA` poblaba en memoria las 6 misiones cuando `teams.json` no contenía registros o al invocar reseteo.
3. **Caché en LocalStorage:** El navegador conservaba la clave `misincol_admin_teams` con datos de versiones previas.

---

## 2. Solución Propuesta

```mermaid
flowchart TD
    A[Inicio de la Plataforma / Consulta /teams] --> B{¿Hay misiones en DB Global?}
    B -->|SÍ| C[Cargar y Renderizar Misiones Reales del Servidor]
    B -->|NO: DB Vacía| D[Cargar Array Vacío 0 Equipos]
    D --> E[KPIs Nacionales en Cero: $ 0 Presupuesto, 0 Misiones]
    D --> F[Mapa de Colombia Limpio sin selecciones huérfanas]
    D --> G[Estado Vacío Limpio en Dashboard: 'No hay misiones registradas']
```

---

## 3. Plan de Cambios Modulares (< 150 líneas)

1. **Frontend (`src/features/admin/application/initialTeams/index.ts`):**
   - Establecer `INITIAL_NATIONAL_TEAMS = []`.
   - Mantener `FIXTURE_NATIONAL_TEAMS` exclusivamente para ejecución de pruebas unitarias aisladas.

2. **Frontend (`src/features/admin/application/admin-dashboard.service.ts`):**
   - En `loadInitialTeams()`, retornar `[]` por defecto si no existen datos en almacenamiento.

3. **Frontend (`src/core/storage/cleanStorage.ts`):**
   - Incrementar versión a `'2026.4.0-clean-v5'` para purgar automáticamente cualquier caché huérfana de equipos genéricos en el cliente.

4. **Frontend (`src/features/admin/infrastructure/superAdmin/super-admin-teams-grid.component.ts`):**
   - Incorporar bloque `@empty` accesible y amigable cuando no existan misiones creadas.

5. **Backend (`src/teams/helpers/initial-teams.data.ts` y `teams.service.ts`):**
   - Establecer `INITIAL_TEAMS_DATA = []`.
   - Limpiar `backend/data/teams.json`, `activities.json` y `objectives.json` como arreglos vacíos `[]`.

---

## 4. Estado de la Propuesta
- **Estado:** 🟢 APROBADA Y EJECUTADA CON ÉXITO
- **Verificación:** 102/102 pruebas en frontend y 50/50 pruebas en backend aprobadas. Compilaciones limpias en Vite y NestJS. Servidor remoto validado con 0 equipos, 0 actividades, 0 objetivos y 1 único usuario coordinador.
