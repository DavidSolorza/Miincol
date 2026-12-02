# Propuesta Técnica 074: Reconciliación Exacta de Usuarios entre Servidor y Clientes

## 1. Contexto y Diagnóstico
El administrador observó que en su sesión aparecían 3 usuarios mientras que al cliente solo le aparecían 2.

### Causas Raíz Identificadas
1. **Retención indefinida de usuarios locales (`security-users.service.ts`):** `syncFromBackend()` ejecutaba `current.forEach(...)` agregando a `merged` cualquier usuario que existiera en `localStorage` aunque ya no existiera en PostgreSQL, conservando usuarios fantasmas o eliminados en otros navegadores.
2. **Bajas sin sincronización (`deleteUser` en `security-users.service.ts`):** Eliminar un usuario solo lo quitaba de `localStorage` sin notificar al servidor (`/security/users/sync`).
3. **Provisión sintética al leer equipos (`admin-dashboard.service.ts`):** `syncFromBackend()` invocaba `ensureTeamLeaderAndMembers(t)` cada vez que descargaba equipos, generando usuarios locales en `localStorage` aunque no existieran en `GET /users`.

---

## 2. Solución (Solo Frontend, $\le 150$ líneas por archivo)
1. **`security-users.service.ts`:**
   - En `syncFromBackend()`, la lista remota es la fuente de verdad cuando responde el servidor: solo se conservan usuarios locales que tengan una mutación pendiente en `outbox`.
   - En `deleteUser()`, sincronizar la lista actualizada con el servidor mediante `syncUserUpdateToBackend`.
2. **`admin-dashboard.service.ts`:**
   - Eliminar la llamada a `ensureTeamLeaderAndMembers` dentro de `syncFromBackend()` (solo debe ejecutarse al crear o editar una misión con cuentas explícitas).

---

## 3. Estado
- **Estado:** 🟢 APROBADA Y EJECUTADA (Solo Frontend)
- **Verificación:** 25 suites / 102 pruebas unitarias aprobadas sin errores y compilación `vite build` exitosa. Todos los archivos $\le 150$ líneas.
