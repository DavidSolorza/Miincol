# Propuesta Técnica 072: Actualización Instantánea en Vivo Sin Recargar la Aplicación

## 1. Contexto y Diagnóstico
El usuario reportó que cuando otra persona realiza un cambio en la plataforma, es necesario reiniciar o recargar la aplicación para ver la actualización:
> *"oye hay un tema que se tarda en actulizar el front, el usuario hizo un cambio y me toca reiniar la app para eso, me gustaria que se haga intantaneo sin tener que recargar"*

### Causas Raíz
1. **Pull solo al iniciar o tras mutación local:** `AdminDashboardService`, `PlanService`, `SecurityUsersService`, `NotificationsService` y `AuditHistoryService` solo descargaban datos al arrancar la app o cuando el mismo navegador completaba un `syncNow()`.
2. **Falta de suscripción en Usuarios y Notificaciones:** `SecurityUsersService` y `NotificationsService` no escuchaban `offline:sync_reconcile`.
3. **Eco innecesario en `PlanService`:** Al aplicar datos descargados del servidor, `persistPlans` emitía `pdm:plan_persisted`, lo cual volvía a activar `syncNow()`.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas por archivo)
1. **Live Pull Automático (`SyncCoordinatorService`):**
   - Cada **8 segundos** (cuando la pestaña está visible, hay internet y JWT válido) y de inmediato al recuperar el foco (`focus` / `visibilitychange`), emitir `offline:sync_reconcile` para refrescar todas las vistas en segundo plano.
2. **Separación Push vs Pull en `PlanService`:**
   - Nuevo método `applyRemotePlans` que actualiza la UI y caché local sin re-disparar `pdm:plan_persisted`.
3. **Suscripción Completa:** Conectar `SecurityUsersService` y `NotificationsService` a `offline:sync_reconcile`.
4. **Actualización de Service Worker (`registerServiceWorker.ts`):** Invocar `reg.update()` al recuperar el foco para detectar nuevos despliegues en Vercel más rápido.

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
